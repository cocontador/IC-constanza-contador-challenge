from datetime import datetime, timezone
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from pymongo.asynchronous.database import AsyncDatabase

from app import config
from app.security import read_token


def get_db(request: Request) -> AsyncDatabase:
    return request.app.state.db


Db = Annotated[AsyncDatabase, Depends(get_db)]


async def get_current_user(request: Request, db: Db) -> dict:
    """Exige un JWT válido y una sesión que siga activa en MongoDB."""
    unauthorized = HTTPException(status_code=401, detail="Sesión no válida")

    claims = read_token(request.cookies.get(config.COOKIE_NAME, ""))
    if claims is None:
        raise unauthorized

    session = await db.sessions.find_one({
        "_id": claims["sid"],
        "user_id": claims["sub"],
        "expires_at": {"$gt": datetime.now(timezone.utc)},
    })
    if session is None:
        raise unauthorized

    user = await db.users.find_one({"_id": session["user_id"]}, {"password_hash": 0})
    if user is None:
        raise unauthorized

    request.state.session_id = session["_id"]
    return user


CurrentUser = Annotated[dict, Depends(get_current_user)]