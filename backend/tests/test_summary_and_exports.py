from datetime import timedelta

from conftest import register

import tasks
from models import ParkingSpot, Reservation, User, db, utcnow


class FakeSMTP:
    sent = []

    def __init__(self, host, port):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def send_message(self, message):
        FakeSMTP.sent.append(message)


def test_email_jobs(app, client, make_lot, monkeypatch):
    monkeypatch.setattr(tasks.smtplib, "SMTP", FakeSMTP)
    register(client, "asha")
    spot = ParkingSpot.query.filter_by(lot_id=make_lot()).first()
    # Always inside last month and always more than 7 days ago.
    last_month = utcnow().replace(day=1) - timedelta(days=20)
    asha = User.query.filter_by(username="asha").one()
    asha.last_login_at = utcnow() - timedelta(days=10)
    db.session.add(Reservation(spot=spot, user=asha, vehicle_number="KA01AB1234", parked_at=last_month,
                               left_at=last_month + timedelta(hours=2), cost=80))
    db.session.commit()

    assert tasks.send_daily_reminders.delay().get() == 1
    assert tasks.send_monthly_reports.delay().get() == 1
    assert "Test Lot" in FakeSMTP.sent[-1].get_body(("html",)).get_content()


def test_admin_summary(client, admin, make_lot):
    make_lot(max_spots=4)
    data = client.get("/api/summary/admin", headers=admin).json
    assert data["total_lots"] == 1 and data["total_spots"] == 4 and data["free"] == 4


def test_user_summary_and_csv_export(client, make_lot):
    asha = register(client, "asha")
    booked = client.post("/api/reservations", json={"lot_id": make_lot(), "vehicle_number": "KA01AB1234"}, headers=asha)
    client.post(f"/api/reservations/{booked.json['id']}/release", headers=asha)

    summary = client.get("/api/summary/me", headers=asha).json
    assert summary["visits_per_lot"] == {"labels": ["Test Lot"], "values": [1]}

    job_id = client.post("/api/exports", headers=asha).json["id"]
    export = client.get(f"/api/exports/{job_id}", headers=asha).json
    assert export["status"] == "done" and "KA01AB1234" in export["csv"]
    assert client.get(f"/api/exports/{job_id}", headers=register(client, "ravi")).status_code == 404


def test_admin_summary_with_no_lots(client, admin):
    data = client.get("/api/summary/admin", headers=admin).json
    assert (data["total_spots"], data["occupied"], data["revenue_today"], data["lot_revenue_month"]) == (0, 0, 0, [])


def add_finished(lot_id, left_at, cost):
    spot = ParkingSpot.query.filter_by(lot_id=lot_id).first()
    user = User.query.filter_by(username="admin").one()
    db.session.add(Reservation(spot=spot, user=user, vehicle_number="KA01AB1234",
                               parked_at=left_at - timedelta(hours=1), left_at=left_at, cost=cost))
    db.session.commit()


def test_revenue_today_counts_only_today(client, admin, make_lot):
    lot_id = make_lot()
    now = utcnow()
    add_finished(lot_id, now, 40)
    add_finished(lot_id, now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(minutes=1), 80)
    assert client.get("/api/summary/admin", headers=admin).json["revenue_today"] == 40


def test_lot_revenue_month_is_sorted_and_includes_empty_lots(client, admin, make_lot):
    quiet, busy = make_lot(), make_lot()
    add_finished(busy, utcnow(), 120)
    rows = client.get("/api/summary/admin", headers=admin).json["lot_revenue_month"]
    assert rows == [{"lot_id": busy, "name": "Test Lot", "revenue": 120},
                    {"lot_id": quiet, "name": "Test Lot", "revenue": 0}]
