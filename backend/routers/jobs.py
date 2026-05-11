"""Jobs CRUD endpoints."""
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Depends, Query
from auth_utils import get_current_admin
from models import JobCreate, JobUpdate, Job

router = APIRouter(prefix="/jobs", tags=["jobs"])
logger = logging.getLogger(__name__)


@router.get("", response_model=List[Job])
async def list_jobs(
    q: Optional[str] = None,
    location: Optional[str] = None,
    type: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    only_open: bool = False,
):
    from server import db
    query = {}
    if status:
        query["status"] = status
    elif only_open:
        query["status"] = "open"
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if type:
        query["type"] = type
    if category:
        query["category"] = {"$regex": f"^{category}$", "$options": "i"}
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"company": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.jobs.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    # add counts
    for d in docs:
        d["applications_count"] = await db.applications.count_documents({"job_id": d["id"]})
    return docs


@router.get("/{job_id}", response_model=Job)
async def get_job(job_id: str):
    from server import db
    job = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job["applications_count"] = await db.applications.count_documents({"job_id": job_id})
    return job


@router.post("", response_model=Job)
async def create_job(payload: JobCreate, admin: dict = Depends(get_current_admin)):
    from server import db
    job = Job(**payload.model_dump(), created_by=admin["id"])
    doc = job.model_dump()
    await db.jobs.insert_one(doc)
    return job


@router.put("/{job_id}", response_model=Job)
async def update_job(job_id: str, payload: JobUpdate, admin: dict = Depends(get_current_admin)):
    from server import db
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No updates provided")
    result = await db.jobs.update_one({"id": job_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    job = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    job["applications_count"] = await db.applications.count_documents({"job_id": job_id})
    return job


@router.delete("/{job_id}")
async def delete_job(job_id: str, admin: dict = Depends(get_current_admin)):
    from server import db
    result = await db.jobs.delete_one({"id": job_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    # Optionally delete applications
    await db.applications.delete_many({"job_id": job_id})
    return {"ok": True}
