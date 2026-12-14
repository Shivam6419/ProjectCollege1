"""
Authentication Routes (/api/auth)
"""
from fastapi import APIRouter, HTTPException, status, Depends
from app.schemas.auth import (
    UserRegisterRequest,
    UserLoginRequest,
    UserProfileResponse,
    TokenResponse
)
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)
from app.database.connection import db_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegisterRequest):
    # Check email duplicate
    if db_service.get_user_by_email(payload.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )

    # Check username duplicate
    if db_service.get_user_by_username(payload.username):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This username is already taken. Please choose another."
        )

    # Allow setting admin only if specified or default to user
    role = "admin" if payload.role == "admin" else "user"

    new_user = {
        "username": payload.username.strip(),
        "email": payload.email.strip().lower(),
        "password_hash": hash_password(payload.password),
        "role": role
    }

    created = db_service.create_user(new_user)
    token = create_access_token({"sub": created["id"], "role": created["role"]})

    profile = UserProfileResponse(
        id=created["id"],
        username=created["username"],
        email=created["email"],
        role=created["role"],
        created_at=created.get("created_at", "")
    )

    return TokenResponse(access_token=token, token_type="bearer", user=profile)


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLoginRequest):
    user = db_service.get_user_by_email(payload.email)
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    token = create_access_token({"sub": user["id"], "role": user["role"]})

    profile = UserProfileResponse(
        id=user["id"],
        username=user["username"],
        email=user["email"],
        role=user["role"],
        created_at=user.get("created_at", "")
    )

    return TokenResponse(access_token=token, token_type="bearer", user=profile)


@router.get("/profile", response_model=UserProfileResponse)
async def get_profile(current_user: dict = Depends(get_current_user)):
    return UserProfileResponse(
        id=current_user["id"],
        username=current_user["username"],
        email=current_user["email"],
        role=current_user["role"],
        created_at=current_user.get("created_at", "")
    )
