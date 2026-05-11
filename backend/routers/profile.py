"""Profile router — manage applicant comprehensive profile + supporting documents."""
import os
import uuid
import logging
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Response
from auth_utils import get_current_user
from services.storage import put_object, get_object
from models import ProfileUpdate, is_profile_complete

router = APIRouter(prefix="/profile", tags=["profile"])
logger = logging.getLogger(__name__)

APP_NAME = os.environ.get("APP_NAME", "erecruitment")

DOCUMENT_KINDS = {"photo", "cv", "ktp", "diploma", "portfolio"}
ALLOWED_PHOTO = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_DOC = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/jpeg", "image/png",
}
MAX_BYTES = 8 * 1024 * 1024


def _ext(name: str) -> str:
    return name.rsplit(".", 1)[-1].lower() if "." in name else "bin"


@router.get("")
async def get_profile(user: dict = Depends(get_current_user)):
    from server import db
    fresh = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    profile = fresh.get("profile") or {}
    profile["profile_completed"] = is_profile_complete(profile)
    return {"user": fresh, "profile": profile}


@router.put("")
async def update_profile(payload: ProfileUpdate, user: dict = Depends(get_current_user)):
    from server import db
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No updates provided")
    # NIK basic validation
    nik = updates.get("nik")
    if nik is not None and nik != "" and (not nik.isdigit() or len(nik) != 16):
        raise HTTPException(status_code=400, detail="NIK must be exactly 16 digits")
    # GPA range
    gpa = updates.get("gpa")
    if gpa is not None and (gpa < 0 or gpa > 4.0):
        raise HTTPException(status_code=400, detail="GPA must be between 0 and 4.0")

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    # Build $set with dotted keys
    set_doc = {f"profile.{k}": v for k, v in updates.items()}
    await db.users.update_one({"id": user["id"]}, {"$set": set_doc})

    fresh = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    profile = fresh.get("profile") or {}
    profile["profile_completed"] = is_profile_complete(profile)
    # persist completion flag too
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"profile.profile_completed": profile["profile_completed"]}},
    )
    return {"user": fresh, "profile": profile}


@router.post("/documents/{kind}")
async def upload_document(
    kind: str,
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    if kind not in DOCUMENT_KINDS:
        raise HTTPException(status_code=400, detail=f"Unknown document kind: {kind}")

    ctype = file.content_type or "application/octet-stream"
    name = file.filename or "file"
    if kind == "photo":
        if ctype not in ALLOWED_PHOTO and _ext(name) not in {"jpg", "jpeg", "png", "webp"}:
            raise HTTPException(status_code=400, detail="Photo must be JPEG/PNG/WebP")
    else:
        if ctype not in ALLOWED_DOC and _ext(name) not in {"pdf", "doc", "docx", "jpg", "jpeg", "png"}:
            raise HTTPException(status_code=400, detail="Document must be PDF/DOC/DOCX/JPG/PNG")

    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=400, detail="File too large (max 8MB)")
    if not data:
        raise HTTPException(status_code=400, detail="File is empty")

    path = f"{APP_NAME}/profile/{user['id']}/{kind}_{uuid.uuid4()}.{_ext(name)}"
    try:
        put_object(path, data, ctype)
    except Exception as e:
        logger.error(f"Storage upload failed: {e}")
        raise HTTPException(status_code=500, detail="Storage upload failed")

    from server import db
    field_map = {
        "photo": ("photo_path", None),
        "cv": ("cv_path", "cv_filename"),
        "ktp": ("ktp_path", "ktp_filename"),
        "diploma": ("diploma_path", "diploma_filename"),
        "portfolio": ("portfolio_path", "portfolio_filename"),
    }
    path_field, fname_field = field_map[kind]
    set_doc = {f"profile.{path_field}": path}
    if fname_field:
        set_doc[f"profile.{fname_field}"] = name
    if kind == "cv":
        set_doc["profile.cv_content_type"] = ctype
    set_doc["profile.updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.users.update_one({"id": user["id"]}, {"$set": set_doc})

    # Refresh completion
    fresh = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    profile = fresh.get("profile") or {}
    completed = is_profile_complete(profile)
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"profile.profile_completed": completed}},
    )
    return {"kind": kind, "path": path, "filename": name, "profile_completed": completed}


@router.get("/documents/{kind}")
async def download_document(kind: str, user: dict = Depends(get_current_user)):
    return await _download_for_user(user["id"], kind, current_user=user)


@router.get("/{user_id}/documents/{kind}")
async def admin_download_document(user_id: str, kind: str, user: dict = Depends(get_current_user)):
    if user.get("role") != "admin" and user.get("id") != user_id:
        raise HTTPException(status_code=403, detail="Not allowed")
    return await _download_for_user(user_id, kind, current_user=user)


async def _download_for_user(user_id: str, kind: str, current_user: dict):
    if kind not in DOCUMENT_KINDS:
        raise HTTPException(status_code=400, detail="Unknown document kind")
    from server import db
    target = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    profile = target.get("profile") or {}
    path_field = {
        "photo": "photo_path",
        "cv": "cv_path",
        "ktp": "ktp_path",
        "diploma": "diploma_path",
        "portfolio": "portfolio_path",
    }[kind]
    path = profile.get(path_field)
    if not path:
        raise HTTPException(status_code=404, detail=f"No {kind} uploaded")
    try:
        data, ctype = get_object(path)
    except Exception as e:
        logger.error(f"Download failed: {e}")
        raise HTTPException(status_code=500, detail="Storage download failed")
    fname = profile.get(f"{kind}_filename") or f"{kind}.bin"
    return Response(
        content=data,
        media_type=ctype,
        headers={"Content-Disposition": f'inline; filename="{fname}"'},
    )
