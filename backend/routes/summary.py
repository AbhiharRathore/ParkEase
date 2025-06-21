from collections import Counter, defaultdict

from flask import Blueprint
from sqlalchemy import func

from models import ParkingLot, ParkingSpot, Reservation, db, utcnow
from routes.auth import admin_required, current_user_id, user_required

bp = Blueprint("summary", __name__, url_prefix="/api/summary")


@bp.get("/admin")
@admin_required
def admin_summary():
    today = utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = today.replace(day=1)
    # The date check sits in the join, so lots with no bookings this month still appear with 0.
    per_lot = (
        db.session.query(ParkingLot.id, ParkingLot.name, func.coalesce(func.sum(Reservation.cost), 0))
        .select_from(ParkingLot)
        .outerjoin(ParkingSpot)
        .outerjoin(Reservation, (Reservation.spot_id == ParkingSpot.id) & (Reservation.left_at >= month_start))
        .group_by(ParkingLot.id)
        .order_by(func.coalesce(func.sum(Reservation.cost), 0).desc(), ParkingLot.id)
        .all()
    )
    status = dict(db.session.query(ParkingSpot.status, func.count()).group_by(ParkingSpot.status).all())

    def revenue_since(start):
        return float(db.session.query(func.sum(Reservation.cost)).filter(Reservation.left_at >= start).scalar() or 0)

    return {
        "total_lots": ParkingLot.query.count(),
        "total_spots": sum(status.values()),
        "occupied": status.get("occupied", 0),
        "free": status.get("free", 0),
        "revenue_today": revenue_since(today),
        "revenue_this_month": revenue_since(month_start),
        "lot_revenue_month": [{"lot_id": i, "name": name, "revenue": float(v)} for i, name, v in per_lot],
    }


@bp.get("/me")
@user_required
def my_summary():
    finished = (
        Reservation.query.filter(Reservation.user_id == current_user_id(), Reservation.left_at.isnot(None))
        .order_by(Reservation.left_at)
        .all()
    )
    spending, visits = defaultdict(float), Counter()
    for r in finished:
        spending[r.left_at.strftime("%b %Y")] += float(r.cost)
        visits[r.spot.lot.name] += 1
    return {
        "total_spent": sum(spending.values()),
        "spending_per_month": {"labels": list(spending), "values": list(spending.values())},
        "visits_per_lot": {"labels": list(visits), "values": list(visits.values())},
    }
