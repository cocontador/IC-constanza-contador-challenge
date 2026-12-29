from datetime import datetime

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app import config

ALGORITHM = "HS256"

_hasher = PasswordHasher()
# Cuando el correo no existe, se activa, para que el login demore lo mismo.
_FAKE_HASH = _hasher.hash("usuario-inexistente")


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        matches = _hasher.verify(password_hash or _FAKE_HASH, password)
    except (VerificationError, InvalidHashError):
        return False
    return matches and password_hash is not None


def create_token(user_id: str, session_id: str, expires_at: datetime) -> str:
    payload = {"sub": user_id, "sid": session_id, "exp": expires_at}
    return jwt.encode(payload, config.JWT_SECRET, algorithm=ALGORITHM)


def read_token(token: str) -> dict | None:
    """Devuelve el contenido del token, o None si la firma o la fecha no son válidas."""
    try:
        return jwt.decode(
            token,
            config.JWT_SECRET,
            algorithms=[ALGORITHM],
            options={"require": ["sub", "sid", "exp"]},
        )
    except jwt.InvalidTokenError:
        return None