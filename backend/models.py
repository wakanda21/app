"""Pydantic models for the Archi Indonesia recruitment portal."""
from datetime import datetime, timezone
from typing import Optional, List
from pydantic import BaseModel, Field, EmailStr, ConfigDict
import uuid


# ----- PROFILE -----
class WorkExperience(BaseModel):
    company: str = ""
    position: str = ""
    start_date: str = ""    # ISO date "YYYY-MM-DD"
    end_date: Optional[str] = ""   # empty = current
    reason_leaving: str = ""
    responsibilities: str = ""


class Profile(BaseModel):
    """Comprehensive applicant profile — captured once, reused per application."""
    model_config = ConfigDict(extra="ignore")

    # 1. Personal Data
    full_name_ktp: str = ""
    nik: str = ""              # 16-digit KTP number
    birth_place: str = ""
    birth_date: str = ""       # ISO YYYY-MM-DD
    address_ktp: str = ""
    address_domicile: str = ""
    marital_status: str = ""   # Single | Married | Divorced
    blood_type: str = ""       # A | B | AB | O | "-"
    health_notes: str = ""

    # 3. Education
    education_level: str = ""  # SMA | D3 | S1 | S2 | S3
    institution: str = ""
    major: str = ""
    graduation_year: Optional[int] = None
    gpa: Optional[float] = None

    # 4. Work Experience (multiple)
    work_experiences: List[WorkExperience] = []

    # 5. Skills & Organisations
    skills: str = ""           # newline / comma-separated
    certifications: str = ""
    organizations: str = ""

    # 6. Family (optional)
    spouse_name: str = ""
    children_names: str = ""
    father_name: str = ""
    mother_name: str = ""

    # 7. Interview-style questions (profile-level)
    strengths: str = ""
    weaknesses: str = ""

    # 8. Supporting documents (storage paths)
    photo_path: Optional[str] = None
    cv_path: Optional[str] = None
    cv_filename: Optional[str] = None
    cv_content_type: Optional[str] = None
    ktp_path: Optional[str] = None
    ktp_filename: Optional[str] = None
    diploma_path: Optional[str] = None
    diploma_filename: Optional[str] = None
    portfolio_path: Optional[str] = None
    portfolio_filename: Optional[str] = None

    profile_completed: bool = False
    updated_at: Optional[str] = None


def is_profile_complete(profile: dict) -> bool:
    """Profile is considered complete when key personal/edu/cv fields are filled."""
    if not profile:
        return False
    required = [
        "full_name_ktp", "nik", "birth_place", "birth_date",
        "address_ktp", "marital_status", "education_level", "institution",
    ]
    if any(not profile.get(k) for k in required):
        return False
    if len(profile.get("nik", "")) != 16:
        return False
    if not profile.get("cv_path"):
        return False
    return True


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    full_name_ktp: Optional[str] = None
    nik: Optional[str] = None
    birth_place: Optional[str] = None
    birth_date: Optional[str] = None
    address_ktp: Optional[str] = None
    address_domicile: Optional[str] = None
    marital_status: Optional[str] = None
    blood_type: Optional[str] = None
    health_notes: Optional[str] = None
    education_level: Optional[str] = None
    institution: Optional[str] = None
    major: Optional[str] = None
    graduation_year: Optional[int] = None
    gpa: Optional[float] = None
    work_experiences: Optional[List[WorkExperience]] = None
    skills: Optional[str] = None
    certifications: Optional[str] = None
    organizations: Optional[str] = None
    spouse_name: Optional[str] = None
    children_names: Optional[str] = None
    father_name: Optional[str] = None
    mother_name: Optional[str] = None
    strengths: Optional[str] = None
    weaknesses: Optional[str] = None


# ----- USER -----
class UserPublic(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: str
    phone: Optional[str] = None
    created_at: str
    profile: Optional[Profile] = None


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    user: UserPublic
    token: str


# ----- JOB -----
class JobBase(BaseModel):
    title: str
    company: str
    location: str
    type: str
    category: str
    description: str
    requirements: str
    salary_range: Optional[str] = None
    status: str = "open"


class JobCreate(JobBase):
    pass


class JobUpdate(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    type: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
    salary_range: Optional[str] = None
    status: Optional[str] = None


class Job(JobBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    created_by: Optional[str] = None
    applications_count: int = 0


# ----- APPLICATION -----
APPLICATION_STATUSES = ["pending", "review", "interview", "accepted", "rejected"]
INFO_SOURCES = ["LinkedIn", "Website Perusahaan", "JobStreet", "Glints", "Referral", "Lainnya"]


class ApplicationStatusUpdate(BaseModel):
    status: str


class AIAnalysis(BaseModel):
    score: int = 0
    summary: str = ""
    strengths: List[str] = []
    gaps: List[str] = []
    skills_matched: List[str] = []
    skills_missing: List[str] = []
    recommendation: str = ""
    analyzed_at: Optional[str] = None


class Application(BaseModel):
    """Single application — references applicant profile (snapshot stored on submit)."""
    model_config = ConfigDict(extra="ignore")
    id: str
    job_id: str
    applicant_id: Optional[str] = None

    # Position-specific answers
    info_source: str = ""
    salary_expectation: str = ""
    available_from: str = ""       # ISO date
    cover_letter: str = ""
    reason_applying: str = ""
    company_knowledge: str = ""

    # Derived/joined display
    full_name: str = ""
    email: Optional[EmailStr] = None
    phone: str = ""
    experience_years: int = 0

    # Snapshot of applicant profile at apply-time (immutable history)
    applicant_snapshot: Optional[dict] = None

    # Per-application CV (override profile CV) — usually identical to profile
    cv_storage_path: Optional[str] = None
    cv_filename: Optional[str] = None
    cv_content_type: Optional[str] = None

    status: str = "pending"
    ai_analysis: Optional[AIAnalysis] = None
    applied_at: str
    job: Optional[dict] = None


# ----- STATS -----
class AdminStats(BaseModel):
    total_jobs: int
    open_jobs: int
    total_applications: int
    applications_by_status: dict
    recent_applications: List[dict] = []
