"""Un error aquí deja entrar a quien no debe."""

from datetime import datetime, timedelta, timezone

import jwt

from app import config
from app.main import app
from app.security import create_token
from tests.conftest import ADMIN, PASSWORD

PUBLIC_PATHS = {"/api/auth/login", "/api/health"}


def test_logout_revokes_the_token_on_the_server(client, login):
    session = login(ADMIN)
    assert client.get("/api/auth/me", headers=session).status_code == 200

    assert client.post("/api/auth/logout", headers=session).status_code == 204

    # Mismo token, como si alguien lo hubiera copiado antes del logout.
    assert client.get("/api/auth/me", headers=session).status_code == 401


def test_logout_only_closes_the_current_session(client, login):
    laptop, phone = login(ADMIN), login(ADMIN)

    client.post("/api/auth/logout", headers=laptop)

    assert client.get("/api/auth/me", headers=laptop).status_code == 401
    assert client.get("/api/auth/me", headers=phone).status_code == 200


def test_login_does_not_reveal_which_emails_exist(client):
    wrong_password = client.post("/api/auth/login", json={"email": ADMIN, "password": "otra"})
    unknown_email = client.post("/api/auth/login", json={"email": "nadie@test.cl", "password": PASSWORD})

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


def test_forged_or_expired_tokens_are_rejected(client, login, db):
    login(ADMIN)
    session_id = db.sessions.find_one()["_id"]  # sesión real y activa
    now = datetime.now(timezone.utc)
    claims = {"sub": "u1", "sid": session_id, "exp": now + timedelta(hours=1)}

    bad_tokens = {
        "firmado con otro secreto": jwt.encode(claims, "x" * 40, algorithm="HS256"),
        "sin firma": jwt.encode(claims, None, algorithm="none"),
        "vencido": create_token("u1", session_id, now - timedelta(minutes=1)),
        "de otro usuario": create_token("u2", session_id, now + timedelta(hours=1)),
    }
    for name, token in bad_tokens.items():
        response = client.get("/api/auth/me", headers={"Cookie": f"{config.COOKIE_NAME}={token}"})
        assert response.status_code == 401, name


def test_every_route_requires_a_session_except_login_and_health(client):
    """Recorre las rutas registradas: si alguien agrega una sin protección, falla."""
    checked = set()
    for path, methods in app.openapi()["paths"].items():
        if path in PUBLIC_PATHS:
            continue
        for method in methods:
            response = client.request(method, path.replace("{folio}", "1"))
            assert response.status_code == 401, f"{method} {path}"
            checked.add(path)

    # Evita que el test pase en falso por no haber recorrido nada.
    assert {"/api/documents", "/api/summary", "/api/auth/me"} <= checked