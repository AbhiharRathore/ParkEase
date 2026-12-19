import os
from datetime import timedelta

from celery.schedules import crontab
from dotenv import load_dotenv

load_dotenv()


def database_url(url):
    # Render and Heroku hand out postgres:// URLs; SQLAlchemy needs a dialect name
    # and we use the psycopg 3 driver.
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


DEFAULT_ADMIN_PASSWORD = "change-me-admin"
DEFAULT_JWT_SECRET = "dev-only-jwt-secret-replace-me-in-production-0123456789"


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", DEFAULT_JWT_SECRET)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    SQLALCHEMY_DATABASE_URI = database_url(os.environ.get("DATABASE_URL", "sqlite:///parkease.db"))
    # Drop dead connections (managed Postgres closes idle ones) instead of erroring.
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}
    FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")

    ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
    ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@parkease.local")
    ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", DEFAULT_ADMIN_PASSWORD)

    MAIL_SERVER = os.environ.get("MAIL_SERVER", "localhost")
    MAIL_PORT = int(os.environ.get("MAIL_PORT", "1025"))
    MAIL_SENDER = os.environ.get("MAIL_SENDER", "no-reply@parkease.local")

    # Redis is optional: without it the cache is skipped, rate limits live in
    # memory and Celery jobs run inside the request instead of on a worker.
    REDIS_URL = os.environ.get("REDIS_URL") or None
    RATELIMIT_STORAGE_URI = REDIS_URL or "memory://"
    CELERY = dict(
        broker_url=REDIS_URL or "memory://",
        result_backend=REDIS_URL or "cache+memory://",
        task_always_eager=not REDIS_URL,
        task_store_eager_result=True,
        beat_schedule={
            "daily-reminders": {
                "task": "tasks.send_daily_reminders",
                "schedule": crontab(hour=18, minute=0),
            },
            "monthly-reports": {
                "task": "tasks.send_monthly_reports",
                "schedule": crontab(day_of_month=1, hour=8, minute=0),
            },
        },
    )


class DevelopmentConfig(Config):
    DEBUG = True


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite://"
    RATELIMIT_ENABLED = False
    REDIS_URL = None
    CELERY = {
        **Config.CELERY,
        "broker_url": "memory://",
        "result_backend": "cache+memory://",
        "task_always_eager": True,
    }


class ProductionConfig(Config):
    DEBUG = False


configs = {
    "development": DevelopmentConfig,
    "test": TestConfig,
    "production": ProductionConfig,
}
