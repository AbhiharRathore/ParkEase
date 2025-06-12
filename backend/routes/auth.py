import re
from functools import wraps

from flask import Blueprint, abort, current_app, jsonify
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.security import check_password_hash

from models import User, db, utcnow
from routes import body, clean

bp = Blueprint("auth", __name__, url_prefix="/api/auth")
jwt = JWTManager()
limiter = Limiter(get_remote_address)
EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


@jwt.unauthorized_loader
@jwt.invalid_token_loader
def bad_token(reason):
    return jsonify(error=reason), 401


@jwt.expired_token_loader
def expired_token(header, payload):
    return jsonify(error="Session expired, please log in again"), 401


def role_required(role):
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            if get_jwt().get("role") != role:
                abort(403, f"Only {role}s can do this")
            return fn(*args, **kwargs)

        return wrapper

    return decorator


admin_required = role_required("admin")
user_required = role_required("user")


def current_user_id():
    return int(get_jwt_identity())


def token_response(user, status=200):
    # Registering signs you in too, so both register and login record the time here.
    user.last_login_at = utcnow()
    db.session.commit()
    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role})
    return {"token": token, "role": user.role, "username": user.username}, status


@bp.post("/register")
@limiter.limit("5 per minute")
def register():
    data = body()
    username, email = clean(data, "username"), clean(data, "email").lower()
    password = str(data.get("password") or "")
    if not 3 <= len(username) <= 30:
        abort(400, "Username must be 3 to 30 characters")
    if len(email) > 120 or not EMAIL.fullmatch(email):
        abort(400, "Enter a valid email address")
    if not 8 <= len(password) <= 128:
        abort(400, "Password must be at least 8 characters")
    if User.query.filter((User.username == username) | (User.email == email)).first():
        abort(409, "Username or email is already taken")

    user = User(username=username, email=email, role="user")
    user.set_password(password)
    db.session.add(user)
    return token_response(user, 201)


@bp.post("/login")
@limiter.limit("5 per minute")
def login():
    data = body()
    username = clean(data, "username")
    user = User.query.filter_by(username=username).first()
    if not user or not check_password_hash(user.password_hash, str(data.get("password") or "")):
        current_app.logger.warning("Failed login for username %r", username)
        abort(401, "Wrong username or password")

    return token_response(user)
