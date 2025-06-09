import random
from datetime import timedelta
from decimal import Decimal

import click
from flask import current_app
from flask.cli import with_appcontext
from flask_migrate import upgrade
from sqlalchemy import text
from werkzeug.security import generate_password_hash

from models import ParkingLot, ParkingSpot, Reservation, User, calculate_cost, db, utcnow

# name, address, PIN, price per hour, bays, latitude, longitude, bays occupied right now
LOTS = [
    ("City Centre", "MG Road, Bengaluru", "560001", "45", 20, 12.9757, 77.6070, 13),
    ("Railway Station", "Gubbi Thotadappa Road, Bengaluru", "560023", "35", 40, 12.9781, 77.5697, 22),
    ("Market Square", "KR Market, Bengaluru", "560002", "30", 10, 12.9647, 77.5772, 10),
    ("Tech Park", "Whitefield, Bengaluru", "560066", "60", 30, 12.9698, 77.7500, 15),
]
# The demo logins only have past bookings; one driver per occupied bay holds the active ones,
# because the database allows one active booking per user.
DEMO_USERS = ["asha", "ravi", "meera"]
DRIVERS = [f"driver{n:02d}" for n in range(1, sum(lot[7] for lot in LOTS) + 1)]
SERIES = "ABCDEFGHJKMNPRSTUVWXYZ"


def plate(rng):
    return f"KA{rng.randint(1, 53):02d}{rng.choice(SERIES)}{rng.choice(SERIES)}{rng.randint(1000, 9999)}"


@click.command("seed")
@click.option("--reset", is_flag=True, help="Drop every table and rebuild the database first.")
@with_appcontext
def seed(reset):
    """Create the admin from .env plus demo users, lots and bookings."""
    if reset:
        db.drop_all()
        db.session.execute(text("DROP TABLE IF EXISTS alembic_version"))
        db.session.commit()
    upgrade()
    if User.query.filter_by(role="admin").first():
        click.echo("Database already has an admin, nothing to seed.")
        return

    config = current_app.config
    admin = User(username=config["ADMIN_USERNAME"], email=config["ADMIN_EMAIL"], role="admin")
    admin.set_password(config["ADMIN_PASSWORD"])

    rng, now = random.Random(7), utcnow()
    plates = {name: plate(rng) for name in DEMO_USERS + DRIVERS}
    shared_hash = generate_password_hash("password123")
    users = [User(username=name, email=f"{name}@example.com", password_hash=shared_hash) for name in plates]
    lots = [
        ParkingLot(name=name, address=address, pincode=pin, price_per_hour=Decimal(price), max_spots=size,
                   latitude=lat, longitude=lng, spots=[ParkingSpot(number=n) for n in range(1, size + 1)])
        for name, address, pin, price, size, lat, lng, _ in LOTS
    ]
    db.session.add_all([admin, *users, *lots])

    for _ in range(60):
        lot, user = rng.choice(lots), rng.choice(users[:len(DEMO_USERS)])
        parked_at = now - timedelta(days=rng.randint(1, 120), hours=rng.randint(0, 10))
        left_at = parked_at + timedelta(minutes=rng.randint(20, 300))
        db.session.add(Reservation(
            spot=rng.choice(lot.spots), user=user, vehicle_number=plates[user.username],
            parked_at=parked_at, left_at=left_at, cost=calculate_cost(lot.price_per_hour, parked_at, left_at),
        ))

    # Cars parked right now, lowest bay numbers first just like real bookings.
    parked = iter(users[len(DEMO_USERS):])
    for lot, (*_, occupied) in zip(lots, LOTS, strict=True):
        for spot in lot.spots[:occupied]:
            user = next(parked)
            spot.status = "occupied"
            db.session.add(Reservation(spot=spot, user=user, vehicle_number=plates[user.username],
                                       parked_at=now - timedelta(minutes=rng.randint(10, 300))))
    db.session.commit()
    click.echo(f"Seeded 1 admin, {len(users)} users, {len(lots)} lots and their bookings.")
