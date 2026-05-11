"""Pydantic models for the e-recruitment app."""
from datetime import datetime, timezone
from typing import Optional, List
from pydantic import BaseModel, Field, EmailStr, ConfigDict
import uuid


# ----- USER -----
class UserPublic(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: str  # admin | applicant
    phone: Optional[str] = None
    created_at: str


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
    type: str  # Full-time | Part-time | Contract | Internship
    category: str
    description: str
    requirements: str
    salary_range: Optional[str] = None
    status: str = "open"  # open | closed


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


class ApplicationCreate(BaseModel):
    job_id: str
    full_name: str
    email: EmailStr
    phone: str
    experience_years: int = 0
    cover_letter: str = ""


class ApplicationStatusUpdate(BaseModel):
    status: str  # one of APPLICATION_STATUSES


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
    model_config = ConfigDict(extra="ignore")
    id: str
    job_id: str
    applicant_id: Optional[str] = None
    full_name: str
    email: EmailStr
    phone: str
    experience_years: int = 0
    cover_letter: str = ""
    cv_storage_path: Optional[str] = None
    cv_filename: Optional[str] = None
    cv_content_type: Optional[str] = None
    status: str = "pending"
    ai_analysis: Optional[AIAnalysis] = None
    applied_at: str
    # joined fields
    job: Optional[dict] = None


# ----- STATS -----
class AdminStats(BaseModel):
    total_jobs: int
    open_jobs: int
    total_applications: int
    applications_by_status: dict
    recent_applications: List[dict] = []
