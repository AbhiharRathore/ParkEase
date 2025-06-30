import logging
import os

from flask import Flask, jsonify
from flask_cors import CORS
from flask_migrate import Migrate
from werkzeug.exceptions import HTTPException

from config import DEFAULT_ADMIN_PASSWORD, DEFAULT_JWT_SECRET, configs
from models import db
from routes import auth, exports, lots, reservations, summary
from seed import seed
from tasks import celery_init_app


def create_app(config_name=None, **overrides):
    config_name = config_name or os.environ.get("APP_ENV", "development")
    app = Flask(__name__)
    app.config.from_object(configs[config_name])
    app.config.update(overrides)
    if config_name == "production" and (
        app.config["ADMIN_PASSWORD"] == DEFAULT_ADMIN_PASSWORD or app.config["JWT_SECRET_KEY"] == DEFAULT_JWT_SECRET
    ):
        raise RuntimeError("Set ADMIN_PASSWORD and JWT_SECRET_KEY before starting in production")

    logging.basicConfig(level=logging.INFO)
    db.init_app(app)
    Migrate(app, db, render_as_batch=True)
    auth.jwt.init_app(app)
    auth.limiter.init_app(app)
    CORS(app, origins=[app.config["FRONTEND_ORIGIN"]])
    celery_init_app(app)
    for module in (auth, lots, reservations, summary, exports):
        app.register_blueprint(module.bp)
    app.cli.add_command(seed)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    @app.errorhandler(HTTPException)
    def http_error(e):
        return jsonify(error=e.description), e.code

    @app.errorhandler(Exception)
    def server_error(e):
        app.logger.exception("Unhandled error")
        return jsonify(error="Something went wrong on our side"), 500

    @app.after_request
    def security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        return response

    return app


app = create_app()
celery = app.extensions["celery"]
