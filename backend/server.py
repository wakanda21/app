"""Main FastAPI app for the Archi Indonesia recruitment portal."""
from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import asyncio
from datetime import datetime, timezone, timedelta
from fastapi import FastAPI, APIRouter
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient

from auth_utils import hash_password, verify_password
from services.storage import init_storage, put_object
from services.ai_analysis import analyze_match
from routers import auth as auth_router
from routers import jobs as jobs_router
from routers import applications as applications_router
from routers import admin as admin_router
from seed_data import SAMPLE_JOBS, SAMPLE_APPLICANTS

# MongoDB
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(title="Archi Indonesia Recruitment API")
api_router = APIRouter(prefix="/api")

SEED_VERSION = "archi-v1"
APP_NAME = os.environ.get("APP_NAME", "erecruitment")


@api_router.get("/")
async def root():
    return {"message": "Archi Indonesia Recruitment API", "status": "ok"}


@api_router.get("/health")
async def health():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}


api_router.include_router(auth_router.router)
api_router.include_router(jobs_router.router)
api_router.include_router(applications_router.router)
api_router.include_router(admin_router.router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


async def _seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@archi.co.id").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        doc = {
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "name": "Archi HR Admin",
            "phone": "",
            "role": "admin",
            "password_hash": hash_password(admin_password),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.users.insert_one(doc)
        logger.info(f"Seeded admin user: {admin_email}")
    else:
        if not verify_password(admin_password, existing["password_hash"]):
            await db.users.update_one(
                {"email": admin_email},
                {"$set": {"password_hash": hash_password(admin_password), "role": "admin"}},
            )
            logger.info("Admin password updated from env.")


async def _maybe_reset_seed():
    """Detect if a previous seed_version is stored; if not matching, drop sample data."""
    meta = await db.meta.find_one({"key": "seed_version"})
    if meta and meta.get("value") == SEED_VERSION:
        return False
    logger.info("Seed version changed — resetting sample data.")
    await db.jobs.delete_many({})
    await db.applications.delete_many({})
    await db.users.delete_many({"role": "applicant"})
    await db.meta.update_one(
        {"key": "seed_version"},
        {"$set": {"value": SEED_VERSION, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return True


async def _seed_sample_jobs():
    count = await db.jobs.count_documents({})
    if count > 0:
        return
    job_id_by_code = {}
    for s in SAMPLE_JOBS:
        job_id = str(uuid.uuid4())
        doc = {
            "id": job_id,
            "title": s["title"],
            "company": s["company"],
            "location": s["location"],
            "type": s["type"],
            "category": s["category"],
            "description": s["description"],
            "requirements": s["requirements"],
            "salary_range": s.get("salary_range"),
            "status": "open",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "created_by": "system",
        }
        await db.jobs.insert_one(doc)
        job_id_by_code[s["code"]] = job_id
    logger.info(f"Seeded {len(SAMPLE_JOBS)} jobs.")
    return job_id_by_code


async def _seed_sample_applicants(job_id_by_code: dict):
    if not job_id_by_code:
        # Fetch existing jobs to build lookup if jobs already existed
        jobs = await db.jobs.find({}, {"_id": 0, "id": 1, "title": 1}).to_list(50)
        # We can't reliably map by code since we didn't store code; use title match heuristic
        for s in SAMPLE_JOBS:
            for j in jobs:
                if j["title"].lower() == s["title"].lower():
                    job_id_by_code[s["code"]] = j["id"]
                    break

    existing = await db.users.count_documents({"role": "applicant"})
    if existing > 0:
        return

    for a in SAMPLE_APPLICANTS:
        acct = a["account"]
        # 1. Create user account
        user_id = str(uuid.uuid4())
        await db.users.insert_one({
            "id": user_id,
            "email": acct["email"].lower(),
            "name": acct["name"],
            "phone": acct["phone"],
            "role": "applicant",
            "password_hash": hash_password(acct["password"]),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

        job_id = job_id_by_code.get(a["job_code"])
        if not job_id:
            logger.warning(f"Skipping applicant {acct['email']} — job {a['job_code']} not found")
            continue

        # 2. Upload CV (as .txt) to object storage
        app_id = str(uuid.uuid4())
        cv_text = a["cv_text"]
        path = f"{APP_NAME}/cv/{user_id}/{app_id}.txt"
        try:
            put_object(path, cv_text.encode("utf-8"), "text/plain")
        except Exception as e:
            logger.error(f"CV upload failed for {acct['email']}: {e}")
            continue

        applied_at = (datetime.now(timezone.utc) - timedelta(days=a["days_ago"])).isoformat()
        form = a["form"]
        app_doc = {
            "id": app_id,
            "job_id": job_id,
            "applicant_id": user_id,
            "full_name": form["full_name"],
            "email": form["email"].lower(),
            "phone": form["phone"],
            "experience_years": form["experience_years"],
            "cover_letter": form["cover_letter"],
            "cv_storage_path": path,
            "cv_filename": f"{form['full_name'].split(',')[0].replace(' ', '_')}_CV.txt",
            "cv_content_type": "text/plain",
            "cv_size": len(cv_text.encode("utf-8")),
            "status": a["status"],
            "ai_analysis": None,
            "applied_at": applied_at,
        }
        await db.applications.insert_one(app_doc)

        # 3. Optionally run AI analysis up-front so admin sees scores
        if a.get("run_ai"):
            try:
                job_doc = await db.jobs.find_one({"id": job_id}, {"_id": 0})
                analysis = await analyze_match(job_doc, app_doc, cv_text, session_id=f"seed-{app_id}")
                analysis["analyzed_at"] = datetime.now(timezone.utc).isoformat()
                await db.applications.update_one({"id": app_id}, {"$set": {"ai_analysis": analysis}})
                logger.info(f"AI analysis pre-computed for {acct['email']} → score {analysis.get('score')}")
            except Exception as e:
                logger.warning(f"Pre-AI analysis failed for {acct['email']}: {e}")

    logger.info(f"Seeded {len(SAMPLE_APPLICANTS)} sample applicants.")


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.jobs.create_index("created_at")
    await db.applications.create_index("job_id")
    await db.applications.create_index("applicant_id")

    await _seed_admin()
    await _maybe_reset_seed()

    # Object Storage must be ready before seeding applicants (uploads CVs)
    storage_ok = True
    try:
        init_storage()
    except Exception as e:
        storage_ok = False
        logger.error(f"Storage init failed: {e}")

    job_id_by_code = await _seed_sample_jobs() or {}
    if storage_ok:
        # Run applicants seeding as a background task to avoid blocking startup
        # (AI analysis can take 10-30s for several applicants)
        asyncio.create_task(_seed_sample_applicants(job_id_by_code))


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
