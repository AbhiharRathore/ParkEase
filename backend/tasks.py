import csv
import io
import smtplib
from collections import Counter
from datetime import timedelta
from email.message import EmailMessage

from celery import Celery, Task, shared_task
from flask import current_app, render_template
from sqlalchemy import or_

from models import Reservation, User, db, utcnow


def celery_init_app(app):
    class FlaskTask(Task):
        def __call__(self, *args, **kwargs):
            with app.app_context():
                return self.run(*args, **kwargs)

    celery_app = Celery(app.name, task_cls=FlaskTask)
    celery_app.config_from_object(app.config["CELERY"])
    celery_app.set_default()
    app.extensions["celery"] = celery_app


def send_email(to, subject, html):
    config = current_app.config
    message = EmailMessage()
    message["Subject"], message["From"], message["To"] = subject, config["MAIL_SENDER"], to
    message.set_content("Open this email in an HTML mail client to read it.")
    message.add_alternative(html, subtype="html")
    with smtplib.SMTP(config["MAIL_SERVER"], config["MAIL_PORT"]) as smtp:
        smtp.send_message(message)


@shared_task
def send_daily_reminders():
    cutoff = utcnow() - timedelta(days=7)
    recent_bookers = db.session.query(Reservation.user_id).filter(Reservation.parked_at >= cutoff)
    users = User.query.filter(
        User.role == "user",
        or_(User.last_login_at.is_(None), User.last_login_at < cutoff),
        User.id.not_in(recent_bookers),
    ).all()
    for user in users:
        send_email(user.email, "Need a parking spot this week?", render_template("reminder.html", user=user))
    return len(users)


@shared_task
def send_monthly_reports():
    month_end = utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    month_start = (month_end - timedelta(days=1)).replace(day=1)
    month = f"{month_start:%B %Y}"
    sent = 0
    for user in User.query.filter_by(role="user"):
        bookings = (
            Reservation.query.filter(
                Reservation.user_id == user.id,
                Reservation.left_at >= month_start,
                Reservation.left_at < month_end,
            )
            .order_by(Reservation.parked_at)
            .all()
        )
        if not bookings:
            continue
        top_lot = Counter(b.spot.lot.name for b in bookings).most_common(1)[0][0]
        html = render_template(
            "monthly_report.html",
            user=user,
            month=month,
            bookings=bookings,
            total=sum(b.cost for b in bookings),
            top_lot=top_lot,
        )
        send_email(user.email, f"Your ParkEase report for {month}", html)
        sent += 1
    return sent


@shared_task
def export_csv(user_id):
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["Lot", "Spot", "Vehicle", "Parked at (UTC)", "Left at (UTC)", "Cost"])
    for r in Reservation.query.filter_by(user_id=user_id).order_by(Reservation.parked_at.desc()):
        writer.writerow([r.spot.lot.name, r.spot.number, r.vehicle_number, r.parked_at, r.left_at or "", r.cost or ""])
    return {"user_id": user_id, "csv": out.getvalue()}
