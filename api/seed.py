"""Carga usuarios, subcontratistas y documentos. Se puede ejecutar varias veces."""

import json
import random
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from argon2 import PasswordHasher
from pymongo import ASCENDING, MongoClient

from app import config

SUBCONTRACTORS = 200
DOCUMENTS = 5_000
REVIEWER_SUBCONTRACTORS = 80
PASSWORD = "MyChallenge2026$1"

SAMPLE = Path(__file__).parent / "data" / "datos-ejemplo.json"
TYPES = ["F30", "F30-1", "employment_contract", "payslip", "mutual_certificate"]
STATUSES = ["pending", "approved", "rejected", "expired"]
STATUS_WEIGHTS = [35, 40, 12, 13]

ACTIVITIES = ["Constructora", "Montajes", "Excavaciones", "Instalaciones", "Obras Civiles",
            "Hormigones", "Estructuras", "Pinturas", "Techumbres", "Climatización"]
NAMES = ["Aconcagua", "Pacífico", "Los Robles", "Cordillera", "Maipo", "Biobío", "Atacama",
        "Reloncaví", "Los Boldos", "Marga Marga", "Llanquihue", "El Roble", "Quilpué",
        "Austral", "Santa Elena", "Curacaví", "Los Aromos", "Itata", "Limarí", "Copihue"]


def rut_dv(number: int) -> str:
    """Dígito verificador chileno (módulo 11)."""
    total = sum(int(d) * (2 + i % 6) for i, d in enumerate(reversed(str(number))))
    rest = 11 - total % 11
    return {11: "0", 10: "K"}.get(rest, str(rest))


def build_subcontractors(rng: random.Random, sample: list[dict]) -> list[dict]:
    missing = SUBCONTRACTORS - len(sample)
    names = [f"{activity} {name}" for activity in ACTIVITIES for name in NAMES]
    rng.shuffle(names)
    taken = {int(s["rut"].split("-")[0]) for s in sample}
    numbers = rng.sample([n for n in range(76_000_000, 78_000_000) if n not in taken], missing)
    generated = [
        {
            "_id": f"sub-{index:03d}",
            "name": f"{name} {rng.choice(['SpA', 'Ltda.', 'S.A.'])}",
            "rut": f"{number}-{rut_dv(number)}",
        }
        for index, (name, number) in enumerate(zip(names, numbers), start=len(sample) + 1)
    ]
    return [{"_id": s["id"], "name": s["name"], "rut": s["rut"]} for s in sample] + generated


def due_date_for(rng: random.Random, status: str, today: date) -> str:
    """La fecha es coherente con el estado: vencido en el pasado, pendiente y aprobado a futuro."""
    if status == "expired":
        days = -rng.randint(1, 365)
    elif status == "rejected":
        days = rng.randint(-180, 365)
    else:
        days = rng.randint(30, 395)
    return (today + timedelta(days=days)).isoformat()


def build_documents(rng: random.Random, sample: list[dict], subs: list[dict], today: date) -> list[dict]:
    documents = [dict(d) for d in sample]
    first_folio = max(d["folio"] for d in sample) + 1
    for folio in range(first_folio, first_folio + DOCUMENTS - len(sample)):
        status = rng.choices(STATUSES, STATUS_WEIGHTS)[0]
        documents.append({
            "folio": folio,
            "type": rng.choice(TYPES),
            "due_date": due_date_for(rng, status, today),
            "status": status,
            "subcontractor_id": rng.choice(subs)["_id"],
        })
    return documents


def build_users(subs: list[dict]) -> list[dict]:
    hasher = PasswordHasher()
    return [
        {
            "_id": "user-admin",
            "email": "admin@challenge.ai",
            "name": "Admin",
            "role": "admin",
            "password_hash": hasher.hash(PASSWORD),
        },
        {
            "_id": "user-reviewer",
            "email": "revisor@challenge.ai",
            "name": "Revisor",
            "role": "reviewer",
            "password_hash": hasher.hash(PASSWORD),
            # Subconjunto fijo: los primeros 80 subcontratistas.
            "subcontractor_ids": [s["_id"] for s in subs[:REVIEWER_SUBCONTRACTORS]],
        },
    ]


def create_indexes(db) -> None:
    db.users.create_index("email", unique=True)
    db.documents.create_index("folio", unique=True)
    db.documents.create_index([("due_date", ASCENDING), ("folio", ASCENDING)])
    db.documents.create_index([("status", ASCENDING), ("due_date", ASCENDING), ("folio", ASCENDING)])
    db.documents.create_index(
        [("subcontractor_id", ASCENDING), ("status", ASCENDING), ("due_date", ASCENDING), ("folio", ASCENDING)]
    )
    # MongoDB borra solo las sesiones que ya vencieron.
    db.sessions.create_index("expires_at", expireAfterSeconds=0)


def seed(db) -> bool:
    """Devuelve False si los datos ya estaban cargados."""
    create_indexes(db)
    # Los usuarios se insertan al final: si existen, la carga anterior terminó completa.
    if db.users.count_documents({}) > 0:
        return False

    db.documents.delete_many({})
    db.subcontractors.delete_many({})

    rng = random.Random(2026)
    today = datetime.now(ZoneInfo("America/Santiago")).date()
    sample = json.loads(SAMPLE.read_text(encoding="utf-8"))
    subs = build_subcontractors(rng, sample["subcontractors"])

    db.subcontractors.insert_many(subs)
    db.documents.insert_many(build_documents(rng, sample["documents"], subs, today))
    db.users.insert_many(build_users(subs))
    return True


if __name__ == "__main__":
    with MongoClient(config.MONGO_URL) as client:
        database = client[config.MONGO_DB]
        loaded = seed(database)
        print("Seed cargado." if loaded else "Los datos ya existían: no se modificó nada.")
        for name in ("users", "subcontractors", "documents"):
            print(f"  {name}: {database[name].count_documents({})}")