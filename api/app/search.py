"""Condiciones de MongoDB para los filtros del listado."""

import unicodedata
from datetime import date

from app.deps import Db
from app.permissions import scope_filter
from app.schemas import DocumentType, Status

# Un folio más largo no existe y excedería el entero que admite MongoDB.
MAX_FOLIO_DIGITS = 15


def normalize(text: str) -> str:
    """Sin tildes, puntos ni mayúsculas: 'Climatización' = 'climatizacion', '76.123.456-0' = '76123456-0'."""
    decomposed = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in decomposed if not unicodedata.combining(c)).replace(".", "").strip()


async def search_condition(db: Db, user: dict, text: str) -> dict:
    """Busca por folio exacto, por parte del nombre o por el inicio del RUT del subcontratista."""
    needle = normalize(text)
    subcontractors = await db.subcontractors.find(scope_filter(user, "_id")).to_list()
    ids = [
        s["_id"]
        for s in subcontractors
        if needle in normalize(s["name"]) or normalize(s["rut"]).startswith(needle)
    ]

    options: list[dict] = [{"subcontractor_id": {"$in": ids}}]
    if needle.isdecimal() and len(needle) <= MAX_FOLIO_DIGITS:
        options.append({"folio": int(needle)})
    return {"$or": options}


async def build_query(
    db: Db,
    user: dict,
    *,
    q: str | None,
    status: Status | None,
    type: DocumentType | None,
    subcontractor_id: str | None,
    due_from: date | None,
    due_to: date | None,
) -> dict:
    # El alcance va primero y todo se suma con $and: ningún filtro puede reemplazarlo.
    conditions = [scope_filter(user)]
    if q and q.strip():
        conditions.append(await search_condition(db, user, q))
    if status:
        conditions.append({"status": status})
    if type:
        conditions.append({"type": type})
    if subcontractor_id:
        conditions.append({"subcontractor_id": subcontractor_id})
    # Las fechas YYYY-MM-DD se ordenan igual como texto. Ambos extremos se incluyen.
    if due_from:
        conditions.append({"due_date": {"$gte": due_from.isoformat()}})
    if due_to:
        conditions.append({"due_date": {"$lte": due_to.isoformat()}})
    return {"$and": conditions}
