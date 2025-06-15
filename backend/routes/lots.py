import math
import re
from decimal import Decimal, InvalidOperation

from flask import Blueprint, abort, request
from sqlalchemy import func, or_

from cache import cache_get, cache_set, clear_lots_cache
from models import ParkingLot, ParkingSpot, Reservation, User, db, iso
from routes import body, clean
from routes.auth import admin_required, limiter

bp = Blueprint("lots", __name__, url_prefix="/api")


def read_lot():
    data = body()
    name, address, pincode = clean(data, "name"), clean(data, "address"), clean(data, "pincode")
    if not 1 <= len(name) <= 100:
        abort(400, "Name must be 1 to 100 characters")
    if not 1 <= len(address) <= 200:
        abort(400, "Address must be 1 to 200 characters")
    if not re.fullmatch(r"\d{6}", pincode):
        abort(400, "PIN code must be exactly 6 digits")
    try:
        price = Decimal(str(data.get("price_per_hour"))).quantize(Decimal("0.01"))
        max_spots = int(data.get("max_spots"))
    except (InvalidOperation, TypeError, ValueError):
        abort(400, "Price and number of spots must be numbers")
    if not price.is_finite() or not 0 < price <= 10000:
        abort(400, "Price per hour must be above 0")
    if not 1 <= max_spots <= 500:
        abort(400, "Number of spots must be between 1 and 500")
    try:
        latitude, longitude = float(data.get("latitude")), float(data.get("longitude"))
    except (TypeError, ValueError):
        abort(400, "Latitude and longitude must be numbers")
    # float() accepts "nan" and "inf", so check for a real number explicitly.
    if not (math.isfinite(latitude) and math.isfinite(longitude)):
        abort(400, "Latitude and longitude must be numbers")
    if not -90 <= latitude <= 90:
        abort(400, "Latitude must be between -90 and 90")
    if not -180 <= longitude <= 180:
        abort(400, "Longitude must be between -180 and 180")
    return dict(name=name, address=address, pincode=pincode, price_per_hour=price, max_spots=max_spots,
                latitude=latitude, longitude=longitude)


def free_counts():
    rows = db.session.query(ParkingSpot.lot_id, func.count()).filter_by(status="free").group_by(ParkingSpot.lot_id)
    return dict(rows.all())


def get_lot(lot_id):
    return db.get_or_404(ParkingLot, lot_id, description="Parking lot not found")


# Public, because the logged-out home page shows the live board.
@bp.get("/lots")
def list_lots():
    search = clean(request.args, "q")[:100]
    key = f"lots:{search.lower()}"
    cached = cache_get(key)
    if cached is not None:
        return cached

    query = ParkingLot.query.order_by(ParkingLot.name)
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(ParkingLot.name.ilike(like), ParkingLot.address.ilike(like), ParkingLot.pincode.startswith(search))
        )
    free = free_counts()
    lots = [lot.to_dict(free.get(lot.id, 0)) for lot in query]
    cache_set(key, lots)
    return lots


@bp.post("/lots")
@admin_required
def create_lot():
    lot = ParkingLot(**read_lot())
    lot.spots = [ParkingSpot(number=n) for n in range(1, lot.max_spots + 1)]
    db.session.add(lot)
    db.session.commit()
    clear_lots_cache()
    return lot.to_dict(lot.max_spots), 201


@bp.put("/lots/<int:lot_id>")
@admin_required
def update_lot(lot_id):
    lot = get_lot(lot_id)
    data = read_lot()
    new_size = data.pop("max_spots")
    for field, value in data.items():
        setattr(lot, field, value)

    if new_size > lot.max_spots:
        lot.spots.extend(ParkingSpot(number=n) for n in range(lot.max_spots + 1, new_size + 1))
    elif new_size < lot.max_spots:
        removed = [spot for spot in lot.spots if spot.number > new_size]
        if any(spot.status == "occupied" for spot in removed):
            abort(409, f"Cannot shrink: a spot above number {new_size} is occupied")
        for spot in removed:
            lot.spots.remove(spot)
    lot.max_spots = new_size
    db.session.commit()
    clear_lots_cache()
    return lot.to_dict(free_counts().get(lot.id, 0))


@bp.delete("/lots/<int:lot_id>")
@admin_required
def delete_lot(lot_id):
    lot = get_lot(lot_id)
    if any(spot.status == "occupied" for spot in lot.spots):
        abort(409, "Cannot delete a lot while cars are parked in it")
    db.session.delete(lot)
    db.session.commit()
    clear_lots_cache()
    return "", 204


# Public for the home page's demo lot, so it returns bay numbers and statuses only.
@bp.get("/lots/<int:lot_id>/bays")
@limiter.limit("60 per minute")
def public_bays(lot_id):
    return [{"number": spot.number, "status": spot.status} for spot in get_lot(lot_id).spots]


@bp.get("/lots/<int:lot_id>/spots")
@admin_required
def spot_grid(lot_id):
    lot = get_lot(lot_id)
    active = Reservation.query.join(ParkingSpot).filter(ParkingSpot.lot_id == lot_id, Reservation.left_at.is_(None))
    by_spot = {r.spot_id: r for r in active}
    spots = []
    for spot in lot.spots:
        r = by_spot.get(spot.id)
        spots.append({
            "id": spot.id,
            "number": spot.number,
            "status": spot.status,
            "username": r and r.user.username,
            "vehicle_number": r and r.vehicle_number,
            "parked_at": r and iso(r.parked_at),
        })
    return {"lot": lot.to_dict(sum(s["status"] == "free" for s in spots)), "spots": spots}


@bp.get("/users")
@admin_required
def list_users():
    query = (
        db.session.query(User, func.count(Reservation.id))
        .outerjoin(Reservation)
        .filter(User.role == "user")
        .group_by(User.id)
        .order_by(User.id)
    )
    search = clean(request.args, "q")[:100]
    if search:
        # Escape the LIKE wildcards so "a%" or "_" match literally.
        like = "%" + search.replace("\\", "\\\\").replace("%", r"\%").replace("_", r"\_") + "%"
        query = query.filter(or_(User.username.ilike(like, escape="\\"), User.email.ilike(like, escape="\\")))
    page = query.paginate(page=request.args.get("page", 1, type=int), per_page=20, error_out=False)
    items = [{**user.to_dict(), "bookings_count": count} for user, count in page.items]
    return {"items": items, "page": page.page, "pages": page.pages, "total": page.total}
