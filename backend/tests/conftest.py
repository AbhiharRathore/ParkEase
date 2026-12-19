import os

import pytest
from sqlalchemy import create_engine, text

from app import create_app
from config import database_url
from models import User, db


def fresh_database(tmp_path, name="test"):
    """URL of an empty database: Postgres when TEST_DATABASE_URL is set, else SQLite.

    SQLite uses a file (not :memory:) so the threads in the race tests share it.
    On Postgres the public schema is wiped, so every test starts from nothing.
    """
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        return f"sqlite:///{tmp_path / f'{name}.db'}"
    url = database_url(url)
    engine = create_engine(url)
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    engine.dispose()
    return url


@pytest.fixture
def app(tmp_path):
    app = create_app("test", SQLALCHEMY_DATABASE_URI=fresh_database(tmp_path))
    with app.app_context():
        db.create_all()
        admin = User(username="admin", email="admin@test.local", role="admin")
        admin.set_password("adminpass1")
        db.session.add(admin)
        db.session.commit()
        yield app
        db.session.remove()
        db.engine.dispose()


@pytest.fixture
def client(app):
    return app.test_client()


def login(client, username, password):
    token = client.post("/api/auth/login", json={"username": username, "password": password}).json["token"]
    return {"Authorization": f"Bearer {token}"}


def register(client, username):
    data = {"username": username, "email": f"{username}@test.local", "password": "password123"}
    return {"Authorization": f"Bearer {client.post('/api/auth/register', json=data).json['token']}"}


@pytest.fixture
def admin(client):
    return login(client, "admin", "adminpass1")


@pytest.fixture
def make_lot(client, admin):
    def make(max_spots=3, price=40):
        data = {"name": "Test Lot", "address": "1 Test Road", "pincode": "560001",
                "price_per_hour": price, "max_spots": max_spots, "latitude": 12.9716, "longitude": 77.5946}
        return client.post("/api/lots", json=data, headers=admin).json["id"]

    return make
