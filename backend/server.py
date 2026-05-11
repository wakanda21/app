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
from routers import profile as profile_router
from seed_data import SAMPLE_JOBS, SAMPLE_APPLICANTS
from seed_profiles import SAMPLE_PROFILES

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

SEED_VERSION = "archi-v2-profile"
APP_NAME = os.environ.get("APP_NAME", "erecruitment")


@api_router.get("/")
async def root():
    return {"message": "Archi Indonesia Recruitment API", "status": "ok"}


@api_router.get("/health")
async def health():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}


api_router.include_router(auth_router.router)
api_router.include_router(profile_router.router)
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
        jobs = await db.jobs.find({}, {"_id": 0, "id": 1, "title": 1}).to_list(50)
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
        email_key = acct["email"].lower()
        profile_seed = SAMPLE_PROFILES.get(email_key, {})

        user_id = str(uuid.uuid4())
        # 1. Create user account with embedded profile
        user_doc = {
            "id": user_id,
            "email": email_key,
            "name": acct["name"],
            "phone": acct["phone"],
            "role": "applicant",
            "password_hash": hash_password(acct["password"]),
            "created_at": datetime.now(timezone.utc).isoformat(),
            "profile": dict(profile_seed),
        }
        await db.users.insert_one(user_doc)

        job_id = job_id_by_code.get(a["job_code"])
        if not job_id:
            logger.warning(f"Skipping applicant {acct['email']} — job {a['job_code']} not found")
            continue

        # 2. Upload CV (.txt) to Object Storage and attach to profile
        app_id = str(uuid.uuid4())
        cv_text = a["cv_text"]
        cv_path = f"{APP_NAME}/profile/{user_id}/cv_{app_id}.txt"
        try:
            put_object(cv_path, cv_text.encode("utf-8"), "text/plain")
        except Exception as e:
            logger.error(f"CV upload failed for {acct['email']}: {e}")
            continue

        # Persist CV reference + completion flag on profile
        await db.users.update_one(
            {"id": user_id},
            {"$set": {
                "profile.cv_path": cv_path,
                "profile.cv_filename": f"{profile_seed.get('full_name_ktp','applicant').replace(' ','_')}_CV.txt",
                "profile.cv_content_type": "text/plain",
                "profile.profile_completed": True,
                "profile.updated_at": datetime.now(timezone.utc).isoformat(),
            }},
        )

        # Re-fetch to get final profile snapshot
        updated_user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
        profile = updated_user.get("profile") or {}

        applied_at = (datetime.now(timezone.utc) - timedelta(days=a["days_ago"])).isoformat()
        form = a["form"]

        # Approximate years of experience from work_experiences (or fallback to seed value)
        exp_years = form.get("experience_years", 0)

        app_doc = {
            "id": app_id,
            "job_id": job_id,
            "applicant_id": user_id,
            # Position-specific answers (sample)
            "info_source": "Website Perusahaan",
            "salary_expectation": "Negotiable",
            "available_from": (datetime.now(timezone.utc) + timedelta(days=30)).date().isoformat(),
            "cover_letter": form["cover_letter"],
            "reason_applying": form["cover_letter"][:200],
            "company_knowledge": "PT Archi Indonesia Tbk adalah salah satu produsen emas pure-play terbesar di Asia Tenggara dengan operasi utama Toka Tindung di Sulawesi Utara.",
            # derived
            "full_name": profile.get("full_name_ktp") or acct["name"],
            "email": email_key,
            "phone": acct["phone"],
            "experience_years": exp_years,
            "applicant_snapshot": profile,
            # CV reference (reuse profile CV)
            "cv_storage_path": cv_path,
            "cv_filename": profile.get("cv_filename"),
            "cv_content_type": "text/plain",
            "status": a["status"],
            "ai_analysis": None,
            "applied_at": applied_at,
        }
        await db.applications.insert_one(app_doc)

        if a.get("run_ai"):
            try:
                job_doc = await db.jobs.find_one({"id": job_id}, {"_id": 0})
                analysis = await analyze_match(job_doc, app_doc, cv_text, session_id=f"seed-{app_id}")
                analysis["analyzed_at"] = datetime.now(timezone.utc).isoformat()
                await db.applications.update_one({"id": app_id}, {"$set": {"ai_analysis": analysis}})
                logger.info(f"AI pre-computed for {acct['email']} → score {analysis.get('score')}")
            except Exception as e:
                logger.warning(f"Pre-AI failed for {acct['email']}: {e}")

    logger.info(f"Seeded {len(SAMPLE_APPLICANTS)} sample applicants with full profiles.")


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
