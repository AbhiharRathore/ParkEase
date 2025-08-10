import pytest
from conftest import register

from app import create_app
from config import DEFAULT_ADMIN_PASSWORD
from models import User


def test_register_and_login(client):
    res = client.post("/api/auth/register", json={"username": "asha", "email": "a@x.in", "password": "password123"})
    assert res.status_code == 201 and res.json["role"] == "user"

    res = client.post("/api/auth/login", json={"username": "asha", "password": "password123"})
    assert res.status_code == 200 and res.json["token"]


def test_register_rejects_bad_input_and_duplicates(client):
    bad = [
        {"username": "ab", "email": "a@x.in", "password": "password123"},
        {"username": "asha", "email": "not-an-email", "password": "password123"},
        {"username": "asha", "email": "a@x.in", "password": "short"},
    ]
    for data in bad:
        assert client.post("/api/auth/register", json=data).status_code == 400
    register(client, "asha")
    res = client.post("/api/auth/register", json={"username": "asha", "email": "b@x.in", "password": "password123"})
    assert res.status_code == 409 and "error" in res.json


def test_role_in_body_is_ignored(client):
    data = {"username": "sneaky", "email": "s@x.in", "password": "password123", "role": "admin"}
    assert client.post("/api/auth/register", json=data).json["role"] == "user"


def test_wrong_password_returns_401(client):
    register(client, "asha")
    res = client.post("/api/auth/login", json={"username": "asha", "password": "wrong-password"})
    assert res.status_code == 401 and res.json == {"error": "Wrong username or password"}


def test_admin_routes_need_admin(client, admin):
    user = register(client, "asha")
    assert client.get("/api/users").status_code == 401
    assert client.get("/api/users", headers=user).status_code == 403
    assert client.get("/api/users", headers=admin).status_code == 200


def test_login_is_rate_limited(tmp_path):
    client = create_app("test", RATELIMIT_ENABLED=True).test_client()
    codes = [client.post("/api/auth/login", json={}).status_code for _ in range(6)]
    assert codes[-1] == 429


def test_production_refuses_default_admin_password():
    with pytest.raises(RuntimeError):
        create_app("production", ADMIN_PASSWORD=DEFAULT_ADMIN_PASSWORD)


def test_register_records_sign_in_time(client):
    register(client, "asha")
    assert User.query.filter_by(username="asha").one().last_login_at is not None
