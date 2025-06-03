import math
from datetime import UTC, datetime

from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash

db = SQLAlchemy()


def utcnow():
    # SQLite drops timezone info, so every time is stored as naive UTC.
    return datetime.now(UTC).replace(tzinfo=None)


def iso(dt):
    return dt.isoformat() + "Z" if dt else None


def calculate_cost(price_per_hour, parked_at, left_at):
    hours = max(1, math.ceil((left_at - parked_at).total_seconds() / 3600))
    return price_per_hour * hours


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(30), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(10), nullable=False, default="user")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    last_login_at = db.Column(db.DateTime)

    reservations = db.relationship("Reservation", back_populates="user")

    __table_args__ = (db.CheckConstraint("role IN ('admin', 'user')", name="ck_user_role"),)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "role": self.role,
            "created_at": iso(self.created_at),
            "last_login_at": iso(self.last_login_at),
        }


class ParkingLot(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    pincode = db.Column(db.String(6), nullable=False)
    price_per_hour = db.Column(db.Numeric(10, 2), nullable=False)
    max_spots = db.Column(db.Integer, nullable=False)
    # Nullable only so lots created before the map existed still load.
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    spots = db.relationship(
        "ParkingSpot",
        back_populates="lot",
        cascade="all, delete-orphan",
        order_by="ParkingSpot.number",
    )

    def to_dict(self, free):
        return {
            "id": self.id,
            "name": self.name,
            "address": self.address,
            "pincode": self.pincode,
            "price_per_hour": float(self.price_per_hour),
            "max_spots": self.max_spots,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "free_spots": free,
            "occupied_spots": self.max_spots - free,
        }


class ParkingSpot(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    lot_id = db.Column(db.Integer, db.ForeignKey("parking_lot.id"), nullable=False)
    number = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(10), nullable=False, default="free")

    lot = db.relationship("ParkingLot", back_populates="spots")
    reservations = db.relationship(
        "Reservation", back_populates="spot", cascade="all, delete-orphan"
    )

    __table_args__ = (
        db.UniqueConstraint("lot_id", "number", name="uq_spot_number_per_lot"),
        db.CheckConstraint("status IN ('free', 'occupied')", name="ck_spot_status"),
    )


class Reservation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    spot_id = db.Column(db.Integer, db.ForeignKey("parking_spot.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    vehicle_number = db.Column(db.String(15), nullable=False)
    parked_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    left_at = db.Column(db.DateTime)
    cost = db.Column(db.Numeric(10, 2))

    spot = db.relationship("ParkingSpot", back_populates="reservations")
    user = db.relationship("User", back_populates="reservations")

    # The database itself refuses a second active booking for the same user.
    __table_args__ = (
        db.Index(
            "uq_one_active_reservation_per_user",
            "user_id",
            unique=True,
            sqlite_where=db.text("left_at IS NULL"),
            postgresql_where=db.text("left_at IS NULL"),
        ),
    )

    def to_dict(self):
        lot = self.spot.lot
        return {
            "id": self.id,
            "lot_id": lot.id,
            "lot_name": lot.name,
            "address": lot.address,
            "price_per_hour": float(lot.price_per_hour),
            "spot_number": self.spot.number,
            "vehicle_number": self.vehicle_number,
            "parked_at": iso(self.parked_at),
            "left_at": iso(self.left_at),
            "cost": float(self.cost) if self.cost is not None else None,
        }
