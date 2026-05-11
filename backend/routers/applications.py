"""Applications router."""
import os
import io
import uuid
import logging
import asyncio
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form, Response
from fastapi.responses import StreamingResponse
from auth_utils import get_current_user, get_current_admin, get_optional_user
from services.storage import put_object, get_object
from services.ai_analysis import extract_cv_text, analyze_match
from services.email_service import (
    send_email,
    application_received_html,
    status_update_html,
)
from models import ApplicationStatusUpdate, APPLICATION_STATUSES

router = APIRouter(prefix="/applications", tags=["applications"])
logger = logging.getLogger(__name__)

APP_NAME = os.environ.get("APP_NAME", "erecruitment")
ALLOWED_CV_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
}
ALLOWED_EXT = {"pdf", "doc", "docx", "txt"}
MAX_CV_BYTES = 8 * 1024 * 1024  # 8MB


def _ext(filename: str) -> str:
    return filename.rsplit(".", 1)[-1].lower() if "." in filename else ""


@router.post("")
async def create_application(
    job_id: str = Form(...),
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    experience_years: int = Form(0),
    cover_letter: str = Form(""),
    cv: UploadFile = File(...),
    user: Optional[dict] = Depends(get_optional_user),
):
    from server import db

    job = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.get("status") != "open":
        raise HTTPException(status_code=400, detail="This job is no longer accepting applications")

    if cv.content_type not in ALLOWED_CV_TYPES and _ext(cv.filename) not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail="CV must be PDF, DOC, DOCX, or TXT")
    data = await cv.read()
    if len(data) > MAX_CV_BYTES:
        raise HTTPException(status_code=400, detail="CV file too large (max 8MB)")
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="CV file is empty")

    app_id = str(uuid.uuid4())
    ext = _ext(cv.filename) or "pdf"
    user_segment = user["id"] if user else "guest"
    path = f"{APP_NAME}/cv/{user_segment}/{app_id}.{ext}"
    try:
        result = put_object(path, data, cv.content_type or "application/octet-stream")
    except Exception as e:
        logger.error(f"Storage upload failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload CV")

    doc = {
        "id": app_id,
        "job_id": job_id,
        "applicant_id": user["id"] if user else None,
        "full_name": full_name,
        "email": email.lower(),
        "phone": phone,
        "experience_years": int(experience_years),
        "cover_letter": cover_letter,
        "cv_storage_path": result["path"],
        "cv_filename": cv.filename,
        "cv_content_type": cv.content_type or "application/octet-stream",
        "cv_size": result.get("size", len(data)),
        "status": "pending",
        "ai_analysis": None,
        "applied_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.applications.insert_one(doc)
    doc.pop("_id", None)

    # Fire-and-forget email
    try:
        asyncio.create_task(
            send_email(
                to=email,
                subject=f"Application received — {job['title']}",
                html=application_received_html(full_name, job["title"], job["company"]),
            )
        )
    except Exception as e:
        logger.warning(f"Email task creation failed: {e}")

    return doc


@router.get("/mine")
async def list_my_applications(user: dict = Depends(get_current_user)):
    from server import db
    apps = await db.applications.find(
        {"applicant_id": user["id"]}, {"_id": 0}
    ).sort("applied_at", -1).to_list(500)
    # attach job info (light)
    for a in apps:
        job = await db.jobs.find_one({"id": a["job_id"]}, {"_id": 0, "description": 0, "requirements": 0})
        a["job"] = job
    return apps


@router.get("")
async def list_applications(
    job_id: Optional[str] = None,
    status: Optional[str] = None,
    admin: dict = Depends(get_current_admin),
):
    from server import db
    query = {}
    if job_id:
        query["job_id"] = job_id
    if status:
        query["status"] = status
    apps = await db.applications.find(query, {"_id": 0}).sort("applied_at", -1).to_list(1000)
    for a in apps:
        job = await db.jobs.find_one({"id": a["job_id"]}, {"_id": 0, "description": 0, "requirements": 0})
        a["job"] = job
    return apps


@router.get("/{app_id}")
async def get_application(app_id: str, user: dict = Depends(get_current_user)):
    from server import db
    app_doc = await db.applications.find_one({"id": app_id}, {"_id": 0})
    if not app_doc:
        raise HTTPException(status_code=404, detail="Application not found")
    # Authorization: admin or owner
    if user.get("role") != "admin" and app_doc.get("applicant_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Not allowed")
    job = await db.jobs.find_one({"id": app_doc["job_id"]}, {"_id": 0})
    app_doc["job"] = job
    return app_doc


@router.put("/{app_id}/status")
async def update_status(
    app_id: str,
    payload: ApplicationStatusUpdate,
    admin: dict = Depends(get_current_admin),
):
    from server import db
    if payload.status not in APPLICATION_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    result = await db.applications.update_one(
        {"id": app_id}, {"$set": {"status": payload.status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Application not found")
    app_doc = await db.applications.find_one({"id": app_id}, {"_id": 0})
    job = await db.jobs.find_one({"id": app_doc["job_id"]}, {"_id": 0})
    try:
        asyncio.create_task(
            send_email(
                to=app_doc["email"],
                subject=f"Application update — {job['title'] if job else ''}",
                html=status_update_html(app_doc["full_name"], job["title"] if job else "", payload.status),
            )
        )
    except Exception as e:
        logger.warning(f"Email task creation failed: {e}")
    app_doc["job"] = job
    return app_doc


@router.post("/{app_id}/analyze")
async def analyze_application(app_id: str, admin: dict = Depends(get_current_admin)):
    from server import db
    app_doc = await db.applications.find_one({"id": app_id}, {"_id": 0})
    if not app_doc:
        raise HTTPException(status_code=404, detail="Application not found")
    job = await db.jobs.find_one({"id": app_doc["job_id"]}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    cv_text = ""
    if app_doc.get("cv_storage_path"):
        try:
            data, ctype = get_object(app_doc["cv_storage_path"])
            cv_text = extract_cv_text(data, ctype, app_doc.get("cv_filename", ""))
        except Exception as e:
            logger.error(f"CV fetch/parse failed: {e}")

    try:
        analysis = await analyze_match(job, app_doc, cv_text, session_id=f"analyze-{app_id}")
    except Exception as e:
        logger.exception(f"AI analysis failed: {e}")
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(e)}")
    analysis["analyzed_at"] = datetime.now(timezone.utc).isoformat()
    await db.applications.update_one({"id": app_id}, {"$set": {"ai_analysis": analysis}})
    return analysis


@router.get("/{app_id}/cv")
async def download_cv(app_id: str, user: dict = Depends(get_current_user)):
    from server import db
    app_doc = await db.applications.find_one({"id": app_id}, {"_id": 0})
    if not app_doc:
        raise HTTPException(status_code=404, detail="Application not found")
    if user.get("role") != "admin" and app_doc.get("applicant_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Not allowed")
    if not app_doc.get("cv_storage_path"):
        raise HTTPException(status_code=404, detail="No CV uploaded")
    try:
        data, ctype = get_object(app_doc["cv_storage_path"])
    except Exception as e:
        logger.error(f"CV download failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch CV")
    filename = app_doc.get("cv_filename") or "cv.pdf"
    return Response(
        content=data,
        media_type=app_doc.get("cv_content_type") or ctype,
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )
