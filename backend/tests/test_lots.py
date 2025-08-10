from decimal import Decimal

from conftest import register

from models import ParkingLot, ParkingSpot, db


def test_create_lot_makes_numbered_spots(client, admin, make_lot):
    lot_id = make_lot(max_spots=5)
    spots = client.get(f"/api/lots/{lot_id}/spots", headers=admin).json["spots"]
    assert [s["number"] for s in spots] == [1, 2, 3, 4, 5]
    assert all(s["status"] == "free" for s in spots)


def test_lot_validation(client, admin):
    good = {"name": "Lot", "address": "Road", "pincode": "560001", "price_per_hour": 40, "max_spots": 10,
            "latitude": 12.97, "longitude": 77.59}
    bad = [{"pincode": "5600"}, {"price_per_hour": 0}, {"max_spots": 501}, {"name": "  "},
           {"latitude": 91}, {"longitude": -181}, {"latitude": "nan"}, {"longitude": None}]
    for change in bad:
        assert client.post("/api/lots", json={**good, **change}, headers=admin).status_code == 400


def test_list_and_search(client, make_lot):
    make_lot()
    assert len(client.get("/api/lots").json) == 1
    assert len(client.get("/api/lots?q=560001").json) == 1
    assert client.get("/api/lots?q=nowhere").json == []


def edit(client, admin, lot_id, size):
    data = {"name": "Test Lot", "address": "1 Test Road", "pincode": "560001", "price_per_hour": 40, "max_spots": size,
            "latitude": 12.97, "longitude": 77.59}
    return client.put(f"/api/lots/{lot_id}", json=data, headers=admin)


def test_resize_lot(client, admin, make_lot):
    lot_id = make_lot(max_spots=3)
    assert edit(client, admin, lot_id, 6).json["max_spots"] == 6
    assert edit(client, admin, lot_id, 2).json["free_spots"] == 2


def test_shrink_and_delete_blocked_while_occupied(client, admin, make_lot):
    lot_id = make_lot(max_spots=3)
    for name in ("asha", "ravi", "meera"):
        client.post("/api/reservations", json={"lot_id": lot_id, "vehicle_number": "KA01AB1234"},
                    headers=register(client, name))
    assert edit(client, admin, lot_id, 2).status_code == 409
    assert client.delete(f"/api/lots/{lot_id}", headers=admin).status_code == 409


def test_delete_free_lot(client, admin, make_lot):
    lot_id = make_lot()
    assert client.delete(f"/api/lots/{lot_id}", headers=admin).status_code == 204
    assert client.delete(f"/api/lots/{lot_id}", headers=admin).status_code == 404


GOOD = {"name": "City Centre", "address": "MG Road", "pincode": "560001", "price_per_hour": 45, "max_spots": 20,
        "latitude": 12.9757, "longitude": 77.6070}


def test_create_lot_returns_coordinates(client, admin):
    res = client.post("/api/lots", json=GOOD, headers=admin)
    assert res.status_code == 201 and res.json["latitude"] == 12.9757 and res.json["longitude"] == 77.6070


def test_rejects_out_of_range_latitude(client, admin):
    res = client.post("/api/lots", json={**GOOD, "latitude": 91}, headers=admin)
    assert res.status_code == 400 and res.json["error"] == "Latitude must be between -90 and 90"


def test_rejects_out_of_range_longitude(client, admin):
    res = client.post("/api/lots", json={**GOOD, "longitude": 181}, headers=admin)
    assert res.status_code == 400 and res.json["error"] == "Longitude must be between -180 and 180"


def test_rejects_missing_coordinates(client, admin):
    data = {k: v for k, v in GOOD.items() if k not in ("latitude", "longitude")}
    res = client.post("/api/lots", json=data, headers=admin)
    assert res.status_code == 400 and res.json["error"] == "Latitude and longitude must be numbers"


def test_rejects_infinite_coordinates(client, admin):
    res = client.post("/api/lots", json={**GOOD, "latitude": "inf"}, headers=admin)
    assert res.status_code == 400


def test_list_includes_lot_without_coordinates(client, app):
    db.session.add(ParkingLot(name="Old Lot", address="Old Road", pincode="560002", price_per_hour=Decimal("30"),
                              max_spots=1, spots=[ParkingSpot(number=1)]))
    db.session.commit()
    lots = client.get("/api/lots").json
    assert lots[0]["name"] == "Old Lot" and lots[0]["latitude"] is None


def test_bays_lists_numbers_and_status(client, make_lot):
    lot_id = make_lot(max_spots=3)
    assert client.get(f"/api/lots/{lot_id}/bays").json == [
        {"number": n, "status": "free"} for n in (1, 2, 3)
    ]


def test_bays_exposes_no_user_data(client, make_lot):
    lot_id = make_lot()
    client.post("/api/reservations", json={"lot_id": lot_id, "vehicle_number": "KA01AB1234"},
                headers=register(client, "asha"))
    bays = client.get(f"/api/lots/{lot_id}/bays").json
    assert bays[0]["status"] == "occupied"
    assert all(set(bay) == {"number", "status"} for bay in bays)


def test_bays_unknown_lot_404(client):
    response = client.get("/api/lots/999/bays")
    assert response.status_code == 404 and response.json == {"error": "Parking lot not found"}


def test_users_search_by_username(client, admin):
    register(client, "asha")
    register(client, "ravi")
    data = client.get("/api/users?q=ASH", headers=admin).json
    assert data["total"] == 1 and data["items"][0]["username"] == "asha"


def test_users_search_treats_wildcards_literally(client, admin):
    register(client, "asha")
    for q in ("a%", "_"):
        assert client.get(f"/api/users?q={q.replace('%', '%25')}", headers=admin).json["total"] == 0


def test_users_include_bookings_count(client, admin, make_lot):
    asha = register(client, "asha")
    register(client, "ravi")
    booked = client.post("/api/reservations", json={"lot_id": make_lot(), "vehicle_number": "KA01AB1234"},
                         headers=asha)
    client.post(f"/api/reservations/{booked.json['id']}/release", headers=asha)
    items = client.get("/api/users", headers=admin).json["items"]
    assert {u["username"]: u["bookings_count"] for u in items} == {"asha": 1, "ravi": 0}
