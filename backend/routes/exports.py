from celery.result import AsyncResult
from flask import Blueprint, abort

from routes.auth import current_user_id, user_required
from tasks import export_csv

bp = Blueprint("exports", __name__, url_prefix="/api/exports")


@bp.post("")
@user_required
def start_export():
    return {"id": export_csv.delay(current_user_id()).id}, 202


@bp.get("/<job_id>")
@user_required
def export_status(job_id):
    job = AsyncResult(job_id)
    if not job.ready():
        return {"status": "pending"}
    if job.failed() or job.result["user_id"] != current_user_id():
        abort(404, "Export not found")
    return {"status": "done", "csv": job.result["csv"]}
