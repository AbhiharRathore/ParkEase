import pytest

from app import create_app
from models import User, db


@pytest.fixture
def app(tmp_path):
    # A file database (not :memory:) so that threads in the race test share it.
    app = create_app("test", SQLALCHEMY_DATABASE_URI=f"sqlite:///{tmp_path / 'test.db'}")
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
