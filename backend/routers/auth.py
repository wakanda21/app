"""Auth router: register, login, logout, me."""
import os
import logging
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Response, Depends
from auth_utils import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)
from models import RegisterRequest, LoginRequest, AuthResponse, UserPublic
import uuid

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger(__name__)


def _set_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=60 * 60 * 24,
        path="/",
    )


@router.post("/register", response_model=AuthResponse)
async def register(payload: RegisterRequest, response: Response):
    from server import db
    email = payload.email.lower()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": email,
        "name": payload.name,
        "phone": payload.phone or "",
        "role": "applicant",
        "password_hash": hash_password(payload.password),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_access_token(user_id, email, "applicant")
    _set_cookie(response, token)
    public = {k: v for k, v in doc.items() if k != "password_hash"}
    return {"user": UserPublic(**public), "token": token}


@router.post("/login", response_model=AuthResponse)
async def login(payload: LoginRequest, response: Response):
    from server import db
    email = payload.email.lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"], user["role"])
    _set_cookie(response, token)
    public = {k: v for k, v in user.items() if k != "password_hash"}
    return {"user": UserPublic(**public), "token": token}


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@router.get("/me", response_model=UserPublic)
async def me(user: dict = Depends(get_current_user)):
    return UserPublic(**user)
