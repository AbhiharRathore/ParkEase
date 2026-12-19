import pytest
from conftest import fresh_database

from app import create_app
from models import ParkingLot, ParkingSpot, Reservation, db
from routes.reservations import PLATE


@pytest.fixture
def seeded(tmp_path):
    # A fresh file database built only by the seed command (which runs the migrations).
    app = create_app("test", SQLALCHEMY_DATABASE_URI=fresh_database(tmp_path, "seed"))
    result = app.test_cli_runner().invoke(args=["seed"])
    assert result.exit_code == 0, result.output
    with app.app_context():
        yield app
        db.session.remove()
        db.engine.dispose()


def test_seed_has_exactly_one_full_lot(seeded):
    full = [lot for lot in ParkingLot.query.all() if all(s.status == "occupied" for s in lot.spots)]
    assert len(full) == 1


def test_seed_occupancy_is_between_40_and_70_percent(seeded):
    occupied = ParkingSpot.query.filter_by(status="occupied").count()
    assert 0.4 <= occupied / ParkingSpot.query.count() <= 0.7


def test_seed_lots_have_coordinates(seeded):
    assert all(lot.latitude is not None and lot.longitude is not None for lot in ParkingLot.query.all())


def test_seed_active_plates_match_the_pattern(seeded):
    active = Reservation.query.filter(Reservation.left_at.is_(None)).all()
    assert active and all(PLATE.fullmatch(r.vehicle_number) for r in active)


def test_every_occupied_spot_has_one_active_booking(seeded):
    occupied = ParkingSpot.query.filter_by(status="occupied").count()
    assert Reservation.query.filter(Reservation.left_at.is_(None)).count() == occupied


def test_seed_matches_the_planned_lots(seeded):
    lots = {lot.name: lot for lot in ParkingLot.query.all()}
    assert set(lots) == {"City Centre", "Railway Station", "Market Square", "Tech Park"}
    assert ParkingSpot.query.filter_by(status="occupied").count() == 60
    assert ParkingSpot.query.count() == 100
