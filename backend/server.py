"""Main FastAPI app for e-recruitment."""
from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
from datetime import datetime, timezone
from fastapi import FastAPI, APIRouter
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient

from auth_utils import hash_password, verify_password
from services.storage import init_storage
from routers import auth as auth_router
from routers import jobs as jobs_router
from routers import applications as applications_router
from routers import admin as admin_router

# MongoDB
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(title="E-Recruitment API")
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"message": "E-Recruitment API", "status": "ok"}


@api_router.get("/health")
async def health():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}


# Mount sub-routers under /api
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
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@erecruit.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        import uuid
        doc = {
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "name": "Administrator",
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


async def _seed_sample_jobs():
    count = await db.jobs.count_documents({})
    if count > 0:
        return
    import uuid
    samples = [
        {
            "title": "Senior Frontend Engineer",
            "company": "Acme Tech",
            "location": "Jakarta, Indonesia",
            "type": "Full-time",
            "category": "Engineering",
            "description": "We are looking for an experienced Frontend Engineer with strong React skills to lead UI development for our flagship product. You'll collaborate with designers and backend engineers to ship polished, performant experiences.",
            "requirements": "5+ years React, TypeScript, Tailwind CSS, REST APIs, state management. Bonus: Next.js, testing libraries, accessibility expertise.",
            "salary_range": "IDR 25 - 40 jt / month",
            "status": "open",
        },
        {
            "title": "Backend Engineer (Python)",
            "company": "Acme Tech",
            "location": "Remote",
            "type": "Full-time",
            "category": "Engineering",
            "description": "Build scalable backend services using FastAPI and MongoDB. Own services end-to-end including design, implementation, and deployment.",
            "requirements": "3+ years Python, FastAPI/Flask, MongoDB or PostgreSQL, Docker, REST. Bonus: Kubernetes, async patterns.",
            "salary_range": "IDR 20 - 35 jt / month",
            "status": "open",
        },
        {
            "title": "UX Designer",
            "company": "Pixel Studio",
            "location": "Bandung, Indonesia",
            "type": "Contract",
            "category": "Design",
            "description": "Design end-to-end product experiences with a focus on user research, wireframing, and high-fidelity prototyping.",
            "requirements": "Portfolio with shipped products, Figma mastery, user research, design systems.",
            "salary_range": "IDR 15 - 25 jt / month",
            "status": "open",
        },
        {
            "title": "Data Analyst Intern",
            "company": "Northwind Data",
            "location": "Jakarta, Indonesia",
            "type": "Internship",
            "category": "Data",
            "description": "Support the analytics team with SQL queries, dashboards, and ad-hoc analyses. Great learning opportunity in a fast-paced environment.",
            "requirements": "Final-year student, SQL basics, Excel, curiosity. Bonus: Python (pandas), Tableau.",
            "salary_range": "IDR 3 - 5 jt / month",
            "status": "open",
        },
    ]
    for s in samples:
        doc = {
            "id": str(uuid.uuid4()),
            **s,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "created_by": "system",
        }
        await db.jobs.insert_one(doc)
    logger.info("Seeded sample jobs.")


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.jobs.create_index("created_at")
    await db.applications.create_index("job_id")
    await db.applications.create_index("applicant_id")
    await _seed_admin()
    await _seed_sample_jobs()
    try:
        init_storage()
    except Exception as e:
        logger.error(f"Storage init failed (non-fatal at boot): {e}")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
