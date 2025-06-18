import re

from flask import Blueprint, abort, current_app, request
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError

from cache import clear_lots_cache
from models import ParkingLot, ParkingSpot, Reservation, calculate_cost, db, utcnow
from routes import body, clean
from routes.auth import current_user_id, user_required

bp = Blueprint("reservations", __name__, url_prefix="/api/reservations")
# State code, district number, optional series letters, 4-digit number: KA01AB1234
PLATE = re.compile(r"[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}")


@bp.post("")
@user_required
def book():
    data = body()
    user_id = current_user_id()
    vehicle = re.sub(r"[\s-]", "", clean(data, "vehicle_number").upper())
    if not PLATE.fullmatch(vehicle):
        abort(400, "Enter a valid vehicle number, like KA01AB1234")
    if not isinstance(data.get("lot_id"), int):
        abort(400, "Choose a parking lot")
    lot = db.get_or_404(ParkingLot, data["lot_id"], description="Parking lot not found")
    if Reservation.query.filter_by(user_id=user_id, left_at=None).first():
        abort(409, "You already have an active booking")

    # Two people can read the same "first free spot" at once. The UPDATE only
    # succeeds while the spot is still free, so exactly one of them gets it.
    for _ in range(2):
        spot = ParkingSpot.query.filter_by(lot_id=lot.id, status="free").order_by(ParkingSpot.number).first()
        if not spot:
            abort(409, "This lot is full")
        claimed = db.session.execute(
            update(ParkingSpot)
            .where(ParkingSpot.id == spot.id, ParkingSpot.status == "free")
            .values(status="occupied")
        ).rowcount
        if claimed:
            reservation = Reservation(spot_id=spot.id, user_id=user_id, vehicle_number=vehicle, parked_at=utcnow())
            db.session.add(reservation)
            try:
                db.session.commit()
            except IntegrityError:
                db.session.rollback()
                abort(409, "You already have an active booking")
            clear_lots_cache()
            current_app.logger.info("User %s booked spot %s in lot %s", user_id, spot.number, lot.id)
            return reservation.to_dict(), 201
        db.session.rollback()
    abort(409, "That spot was just taken, please try again")


@bp.post("/<int:reservation_id>/release")
@user_required
def release(reservation_id):
    # Filtering by owner means someone else's id looks exactly like a missing one.
    mine = Reservation.query.filter_by(id=reservation_id, user_id=current_user_id())
    reservation = mine.first_or_404(description="Booking not found")
    now = utcnow()
    cost = calculate_cost(reservation.spot.lot.price_per_hour, reservation.parked_at, now)
    # Only one request can fill left_at while it is still empty, so a double click
    # releases the bay and charges for it exactly once.
    released = db.session.execute(
        update(Reservation)
        .where(Reservation.id == reservation.id, Reservation.left_at.is_(None))
        .values(left_at=now, cost=cost)
    ).rowcount
    if not released:
        db.session.rollback()
        abort(409, "This booking is already released")
    reservation.spot.status = "free"
    db.session.commit()
    clear_lots_cache()
    current_app.logger.info("User %s released booking %s", reservation.user_id, reservation.id)
    return reservation.to_dict()


@bp.get("/me")
@user_required
def my_reservations():
    mine = Reservation.query.filter_by(user_id=current_user_id())
    current = mine.filter(Reservation.left_at.is_(None)).first()
    page = (
        mine.filter(Reservation.left_at.isnot(None))
        .order_by(Reservation.parked_at.desc())
        .paginate(page=request.args.get("page", 1, type=int), per_page=20, error_out=False)
    )
    return {
        "current": current.to_dict() if current else None,
        "history": [r.to_dict() for r in page.items],
        "page": page.page,
        "pages": page.pages,
        "total": page.total,
    }
