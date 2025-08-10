import threading
from datetime import datetime, timedelta
from decimal import Decimal

from conftest import register

from models import Reservation, calculate_cost, db

START = datetime(2026, 1, 1, 10, 0)


def book(client, headers, lot_id, plate="KA01AB1234"):
    return client.post("/api/reservations", json={"lot_id": lot_id, "vehicle_number": plate}, headers=headers)


def test_billing_rounds_up_with_one_hour_minimum():
    price = Decimal("40.00")
    for minutes, hours in [(0, 1), (1, 1), (60, 1), (61, 2), (150, 3)]:
        assert calculate_cost(price, START, START + timedelta(minutes=minutes)) == price * hours


def test_book_gives_lowest_free_spot(client, make_lot):
    lot_id = make_lot()
    assert book(client, register(client, "asha"), lot_id).json["spot_number"] == 1
    assert book(client, register(client, "ravi"), lot_id, "ka 05 mn 4321").json["spot_number"] == 2


def test_book_rules(client, make_lot):
    lot_id = make_lot(max_spots=1)
    asha, ravi = register(client, "asha"), register(client, "ravi")
    assert book(client, asha, lot_id, "NOT A PLATE").status_code == 400
    assert book(client, asha, 999).status_code == 404
    assert book(client, asha, lot_id).status_code == 201
    assert book(client, asha, lot_id).status_code == 409
    assert book(client, ravi, lot_id).json == {"error": "This lot is full"}


def test_release_bills_and_frees_spot(app, client, make_lot):
    lot_id = make_lot(max_spots=1, price=40)
    asha = register(client, "asha")
    reservation_id = book(client, asha, lot_id).json["id"]
    with app.app_context():
        db.session.get(Reservation, reservation_id).parked_at -= timedelta(minutes=125)
        db.session.commit()

    res = client.post(f"/api/reservations/{reservation_id}/release", headers=asha)
    assert res.status_code == 200 and res.json["cost"] == 120.0
    assert client.post(f"/api/reservations/{reservation_id}/release", headers=asha).status_code == 409
    assert client.get("/api/lots").json[0]["free_spots"] == 1


def test_cannot_release_someone_elses_booking(client, make_lot):
    reservation_id = book(client, register(client, "asha"), make_lot()).json["id"]
    res = client.post(f"/api/reservations/{reservation_id}/release", headers=register(client, "ravi"))
    assert res.status_code == 404


def test_my_reservations(client, make_lot):
    asha = register(client, "asha")
    reservation_id = book(client, asha, make_lot()).json["id"]
    assert client.get("/api/reservations/me", headers=asha).json["current"]["id"] == reservation_id
    client.post(f"/api/reservations/{reservation_id}/release", headers=asha)
    data = client.get("/api/reservations/me", headers=asha).json
    assert data["current"] is None and len(data["history"]) == 1


def test_two_users_race_for_the_last_spot(app, client, make_lot):
    lot_id = make_lot(max_spots=1)
    users = [register(client, "asha"), register(client, "ravi")]
    start, codes = threading.Barrier(2), []

    def attempt(headers):
        own_client = app.test_client()
        start.wait()
        codes.append(book(own_client, headers, lot_id).status_code)

    threads = [threading.Thread(target=attempt, args=(h,)) for h in users]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sorted(codes) == [201, 409]
    assert client.get("/api/lots").json[0]["free_spots"] == 0


def test_concurrent_release_charges_once(app, client, make_lot):
    lot_id = make_lot(max_spots=1, price=40)
    asha = register(client, "asha")
    reservation_id = book(client, asha, lot_id).json["id"]
    start, codes = threading.Barrier(2), []

    def attempt():
        own_client = app.test_client()
        start.wait()
        codes.append(own_client.post(f"/api/reservations/{reservation_id}/release", headers=asha).status_code)

    threads = [threading.Thread(target=attempt) for _ in range(2)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sorted(codes) == [200, 409]
    db.session.expire_all()
    reservation = db.session.get(Reservation, reservation_id)
    assert reservation.cost == Decimal("40.00") and reservation.spot.status == "free"


def test_cost_boundaries():
    t = datetime(2026, 1, 1)
    assert calculate_cost(Decimal("40"), t, t) == 40
    assert calculate_cost(Decimal("40"), t, t + timedelta(hours=1)) == 40
    assert calculate_cost(Decimal("40"), t, t + timedelta(hours=1, seconds=1)) == 80
