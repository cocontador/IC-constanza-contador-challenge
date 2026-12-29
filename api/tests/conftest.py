import pytest
from argon2 import PasswordHasher
from fastapi.testclient import TestClient
from pymongo import MongoClient

from app import config
from app.main import app
from seed import create_indexes

PASSWORD = "clave-de-prueba"
PASSWORD_HASH = PasswordHasher().hash(PASSWORD)

ADMIN = "admin@test.cl"
REVIEWER = "revisor@test.cl"


def document(folio: int, status: str, subcontractor_id: str) -> dict:
    return {
        "folio": folio,
        "type": "F30",
        "due_date": "2027-01-31",
        "status": status,
        "subcontractor_id": subcontractor_id,
    }


@pytest.fixture
def db():
    """Base real de MongoDB, limpia y con pocos datos conocidos en cada test."""
    # Seguro: este fixture borra la base, así que solo acepta una de pruebas.
    assert config.MONGO_DB.endswith("_test"), "Los tests solo corren en una base *_test"

    with MongoClient(config.MONGO_URL) as client:
        client.drop_database(config.MONGO_DB)
        database = client[config.MONGO_DB]
        create_indexes(database)
        database.subcontractors.insert_many([
            {"_id": "propio", "name": "Propio SpA", "rut": "76123456-0"},
            {"_id": "ajeno", "name": "Ajeno Ltda.", "rut": "77654321-7"},
        ])
        database.documents.insert_many([
            document(1, "pending", "propio"),
            document(2, "expired", "propio"),
            document(3, "pending", "ajeno"),
            document(4, "rejected", "ajeno"),
            document(5, "expired", "ajeno"),
        ])
        database.users.insert_many([
            {"_id": "u1", "email": ADMIN, "name": "Admin", "role": "admin",
            "password_hash": PASSWORD_HASH},
            {"_id": "u2", "email": REVIEWER, "name": "Revisor", "role": "reviewer",
            "password_hash": PASSWORD_HASH, "subcontractor_ids": ["propio"]},
        ])
        yield database
        client.drop_database(config.MONGO_DB)


@pytest.fixture
def client(db):
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def login(client):
    """Inicia sesión y devuelve la cookie como header, para manejar varias sesiones a la vez."""

    def _login(email: str) -> dict:
        response = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
        assert response.status_code == 200
        token = response.cookies[config.COOKIE_NAME]
        client.cookies.clear()
        return {"Cookie": f"{config.COOKIE_NAME}={token}"}

    return _login