import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app import config
from app.deps import CurrentUser, Db
from app.security import create_token, verify_password

public_router = APIRouter(prefix="/auth")
private_router = APIRouter(prefix="/auth")


class LoginIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)


class UserOut(BaseModel):
    email: str
    name: str
    role: str


@public_router.post("/login")
async def login(body: LoginIn, response: Response, db: Db) -> UserOut:
    user = await db.users.find_one({"email": body.email.strip().lower()})
    password_hash = user["password_hash"] if user else None

    if not await run_in_threadpool(verify_password, body.password, password_hash):
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")

    session_id = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=config.SESSION_HOURS)
    await db.sessions.insert_one({
        "_id": session_id,
        "user_id": user["_id"],
        "created_at": now,
        "expires_at": expires_at,
    })

    response.set_cookie(
        config.COOKIE_NAME,
        create_token(user["_id"], session_id, expires_at),
        max_age=config.SESSION_HOURS * 3600,
        httponly=True,
        secure=config.COOKIE_SECURE,
        samesite="lax",
    )
    return UserOut(**user)


@private_router.post("/logout", status_code=204)
async def logout(request: Request, response: Response, user: CurrentUser, db: Db) -> None:
    await db.sessions.delete_one({"_id": request.state.session_id})
    response.delete_cookie(
        config.COOKIE_NAME, httponly=True, secure=config.COOKIE_SECURE, samesite="lax"
    )


@private_router.get("/me")
async def me(user: CurrentUser) -> UserOut:
    return UserOut(**user)