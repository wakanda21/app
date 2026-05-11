"""
E-Recruitment backend tests.
Covers: auth (register/login/me), jobs CRUD (admin guard), applications
(multipart upload, list/mine, status update, AI analyze, CV download),
admin stats.
"""
import os
import io
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://recruit-flow-95.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@erecruit.com"
ADMIN_PASSWORD = "admin123"

TS = int(time.time())
APPLICANT_EMAIL = f"applicant-{TS}@test.com"
APPLICANT_PASSWORD = "Applicant123!"
APPLICANT_NAME = "Test Applicant"


# ---------------- Fixtures ----------------
@pytest.fixture
def session():
    # Fresh session per test to avoid cookie leakage between roles
    return requests.Session()


@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["user"]["role"] == "admin"
    return data["token"]


@pytest.fixture(scope="session")
def applicant_token():
    s = requests.Session()
    r = s.post(f"{API}/auth/register", json={
        "email": APPLICANT_EMAIL,
        "password": APPLICANT_PASSWORD,
        "name": APPLICANT_NAME,
        "phone": "0812345678",
    })
    assert r.status_code == 200, f"Register failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["user"]["email"] == APPLICANT_EMAIL
    assert data["user"]["role"] == "applicant"
    assert isinstance(data["token"], str) and len(data["token"]) > 0
    return data["token"]


def _admin_headers(token):
    return {"Authorization": f"Bearer {token}"}


def _make_sample_pdf() -> bytes:
    """Minimal valid PDF bytes."""
    return (
        b"%PDF-1.1\n"
        b"1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
        b"2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n"
        b"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n"
        b"4 0 obj<</Length 75>>stream\n"
        b"BT /F1 12 Tf 20 100 Td (John Doe - Senior Frontend Engineer React TS) Tj ET\n"
        b"endstream endobj\n"
        b"5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n"
        b"xref\n0 6\n0000000000 65535 f \n0000000010 00000 n \n0000000060 00000 n \n0000000110 00000 n \n0000000210 00000 n \n0000000330 00000 n \ntrailer<</Size 6/Root 1 0 R>>\nstartxref\n400\n%%EOF"
    )


# ---------------- Health ----------------
def test_health(session):
    r = session.get(f"{API}/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# ---------------- Auth ----------------
def test_login_admin_role(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200
    data = r.json()
    assert data["user"]["role"] == "admin"
    assert data["user"]["email"] == ADMIN_EMAIL
    assert "token" in data and len(data["token"]) > 0


def test_login_invalid_password(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
    assert r.status_code == 401


def test_register_duplicate_returns_400(applicant_token):
    r = requests.post(f"{API}/auth/register", json={
        "email": APPLICANT_EMAIL, "password": "abcdef", "name": "dup"
    })
    assert r.status_code == 400


def test_me_with_bearer(session, applicant_token):
    r = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {applicant_token}"})
    assert r.status_code == 200
    data = r.json()
    assert data["email"] == APPLICANT_EMAIL
    assert data["role"] == "applicant"


def test_me_unauthorized(session):
    # use a clean session to avoid cookies leaking
    s = requests.Session()
    r = s.get(f"{API}/auth/me")
    assert r.status_code == 401


# ---------------- Jobs ----------------
def test_list_jobs_public(session):
    r = session.get(f"{API}/jobs")
    assert r.status_code == 200
    jobs = r.json()
    assert isinstance(jobs, list)
    assert len(jobs) >= 4  # seeded
    for j in jobs:
        assert "id" in j and "title" in j and "applications_count" in j


def test_filter_jobs_by_type_and_category(session):
    r = session.get(f"{API}/jobs", params={"type": "Internship", "category": "Data"})
    assert r.status_code == 200
    jobs = r.json()
    assert all(j["type"] == "Internship" for j in jobs)
    assert any("Data" in j["category"] for j in jobs)


def test_filter_jobs_q_only_open(session):
    r = session.get(f"{API}/jobs", params={"q": "Frontend", "only_open": "true"})
    assert r.status_code == 200
    jobs = r.json()
    assert len(jobs) >= 1
    assert all(j["status"] == "open" for j in jobs)


def test_get_job_by_id(session):
    r = session.get(f"{API}/jobs")
    job_id = r.json()[0]["id"]
    r2 = session.get(f"{API}/jobs/{job_id}")
    assert r2.status_code == 200
    assert r2.json()["id"] == job_id


def test_create_job_requires_admin(session):
    payload = {
        "title": "TEST_Unauth Job",
        "company": "X",
        "location": "Y",
        "type": "Full-time",
        "category": "Engineering",
        "description": "d",
        "requirements": "r",
        "status": "open",
    }
    r = session.post(f"{API}/jobs", json=payload)
    assert r.status_code in (401, 403)


@pytest.fixture(scope="session")
def created_job_id(admin_token):
    payload = {
        "title": "TEST_QA Engineer",
        "company": "Test Co",
        "location": "Jakarta",
        "type": "Full-time",
        "category": "Engineering",
        "description": "Test description for QA Engineer role with React frontend experience.",
        "requirements": "React, JS, Python, FastAPI, MongoDB knowledge required.",
        "salary_range": "IDR 10-20 jt",
        "status": "open",
    }
    r = requests.post(f"{API}/jobs", json=payload, headers=_admin_headers(admin_token))
    assert r.status_code == 200, r.text
    job = r.json()
    assert job["title"] == payload["title"]
    assert "id" in job
    return job["id"]


def test_get_created_job_persists(session, created_job_id):
    r = session.get(f"{API}/jobs/{created_job_id}")
    assert r.status_code == 200
    assert r.json()["title"] == "TEST_QA Engineer"


def test_update_job(session, admin_token, created_job_id):
    r = session.put(
        f"{API}/jobs/{created_job_id}",
        json={"title": "TEST_QA Engineer Updated", "status": "open"},
        headers=_admin_headers(admin_token),
    )
    assert r.status_code == 200
    assert r.json()["title"] == "TEST_QA Engineer Updated"
    # Verify persisted
    r2 = session.get(f"{API}/jobs/{created_job_id}")
    assert r2.json()["title"] == "TEST_QA Engineer Updated"


# ---------------- Applications ----------------
@pytest.fixture(scope="session")
def application_id(applicant_token, created_job_id):
    pdf_bytes = _make_sample_pdf()
    files = {"cv": ("resume.pdf", io.BytesIO(pdf_bytes), "application/pdf")}
    form = {
        "job_id": created_job_id,
        "full_name": "John Doe",
        "email": APPLICANT_EMAIL,
        "phone": "08123456789",
        "experience_years": "5",
        "cover_letter": "I am a passionate React frontend engineer with 5 years of experience.",
    }
    r = requests.post(
        f"{API}/applications",
        data=form,
        files=files,
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert r.status_code == 200, f"Create application failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["job_id"] == created_job_id
    assert data["full_name"] == "John Doe"
    assert data["status"] == "pending"
    assert data["cv_storage_path"]
    assert data["cv_size"] > 0
    return data["id"]


def test_application_created(application_id):
    assert isinstance(application_id, str)


def test_applications_mine(session, applicant_token, application_id):
    r = session.get(
        f"{API}/applications/mine",
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert r.status_code == 200
    apps = r.json()
    assert any(a["id"] == application_id for a in apps)
    for a in apps:
        assert "job" in a


def test_admin_list_applications(session, admin_token, application_id, created_job_id):
    r = session.get(
        f"{API}/applications",
        params={"job_id": created_job_id},
        headers=_admin_headers(admin_token),
    )
    assert r.status_code == 200
    apps = r.json()
    assert any(a["id"] == application_id for a in apps)
    assert all(a["job_id"] == created_job_id for a in apps)


def test_application_detail_by_owner(session, applicant_token, application_id):
    r = session.get(
        f"{API}/applications/{application_id}",
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["id"] == application_id
    assert "job" in data


def test_application_detail_by_other_forbidden(session, application_id):
    # Register a different applicant
    other_email = f"other-{int(time.time())}-{os.getpid()}@test.com"
    r = session.post(f"{API}/auth/register", json={
        "email": other_email, "password": "x123456", "name": "Other"
    })
    other_token = r.json()["token"]
    r2 = requests.get(  # new session - no cookies
        f"{API}/applications/{application_id}",
        headers={"Authorization": f"Bearer {other_token}"},
    )
    assert r2.status_code == 403


def test_update_application_status_admin(session, admin_token, application_id):
    r = session.put(
        f"{API}/applications/{application_id}/status",
        json={"status": "review"},
        headers=_admin_headers(admin_token),
    )
    assert r.status_code == 200
    assert r.json()["status"] == "review"
    # Verify persisted
    r2 = session.get(
        f"{API}/applications/{application_id}",
        headers=_admin_headers(admin_token),
    )
    assert r2.json()["status"] == "review"


def test_update_status_requires_admin(applicant_token, application_id):
    r = requests.put(
        f"{API}/applications/{application_id}/status",
        json={"status": "accepted"},
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert r.status_code in (401, 403)


def test_download_cv(session, admin_token, application_id):
    r = session.get(
        f"{API}/applications/{application_id}/cv",
        headers=_admin_headers(admin_token),
    )
    assert r.status_code == 200
    assert len(r.content) > 100
    assert r.headers.get("content-type", "").startswith("application/pdf") or "pdf" in r.headers.get("content-type", "")


def test_ai_analyze(session, admin_token, application_id):
    r = session.post(
        f"{API}/applications/{application_id}/analyze",
        headers=_admin_headers(admin_token),
        timeout=60,
    )
    assert r.status_code == 200, r.text
    data = r.json()
    assert "score" in data
    assert isinstance(data["score"], int) or isinstance(data["score"], float)
    assert 0 <= int(data["score"]) <= 100
    for key in ("summary", "strengths", "gaps", "skills_matched", "skills_missing", "recommendation"):
        assert key in data, f"Missing key: {key}"
    assert isinstance(data["strengths"], list)
    assert isinstance(data["gaps"], list)


# ---------------- Admin stats ----------------
def test_admin_stats(session, admin_token):
    r = session.get(f"{API}/admin/stats", headers=_admin_headers(admin_token))
    assert r.status_code == 200
    data = r.json()
    for key in ("total_jobs", "open_jobs", "total_applications", "applications_by_status", "recent_applications"):
        assert key in data
    assert data["total_jobs"] >= 1
    assert data["total_applications"] >= 1
    for s in ("pending", "review", "interview", "accepted", "rejected"):
        assert s in data["applications_by_status"]


def test_admin_stats_requires_admin(applicant_token):
    r = requests.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {applicant_token}"})
    assert r.status_code in (401, 403)


# ---------------- Cleanup ----------------
def test_zz_delete_job(session, admin_token, created_job_id):
    r = session.delete(f"{API}/jobs/{created_job_id}", headers=_admin_headers(admin_token))
    assert r.status_code == 200
    r2 = session.get(f"{API}/jobs/{created_job_id}")
    assert r2.status_code == 404
