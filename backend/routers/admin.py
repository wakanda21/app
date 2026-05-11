"""Admin stats router."""
from fastapi import APIRouter, Depends
from auth_utils import get_current_admin

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
async def admin_stats(admin: dict = Depends(get_current_admin)):
    from server import db
    total_jobs = await db.jobs.count_documents({})
    open_jobs = await db.jobs.count_documents({"status": "open"})
    total_applications = await db.applications.count_documents({})

    by_status = {}
    for s in ["pending", "review", "interview", "accepted", "rejected"]:
        by_status[s] = await db.applications.count_documents({"status": s})

    recent = await db.applications.find({}, {"_id": 0}).sort("applied_at", -1).limit(5).to_list(5)
    for a in recent:
        job = await db.jobs.find_one({"id": a["job_id"]}, {"_id": 0, "title": 1, "company": 1})
        a["job"] = job

    return {
        "total_jobs": total_jobs,
        "open_jobs": open_jobs,
        "total_applications": total_applications,
        "applications_by_status": by_status,
        "recent_applications": recent,
    }
