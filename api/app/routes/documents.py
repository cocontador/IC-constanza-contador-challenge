from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from app.deps import CurrentUser, Db
from app.permissions import scope_filter
from app.queries import JOIN_SUBCONTRACTOR, to_document
from app.schemas import DocumentOut, DocumentPage, Status, StatusIn

router = APIRouter(prefix="/documents")


async def find_document(db: Db, user: dict, folio: int) -> DocumentOut:
    cursor = await db.documents.aggregate([
        {"$match": {"$and": [scope_filter(user), {"folio": folio}]}},
        *JOIN_SUBCONTRACTOR,
    ])
    rows = await cursor.to_list()
    if not rows:
        # Mismo 404 si no existe o si es ajeno: no revelamos que existe.
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    return to_document(rows[0])


@router.get("")
async def list_documents(
    user: CurrentUser,
    db: Db,
    status: Status | None = None,
    subcontractor_id: str | None = None,
    page: Annotated[int, Query(ge=1, le=100_000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> DocumentPage:
    filters: dict = {}
    if status:
        filters["status"] = status
    if subcontractor_id:
        filters["subcontractor_id"] = subcontractor_id

    # $and suma las condiciones: el filtro del usuario nunca reemplaza al alcance.
    query = {"$and": [scope_filter(user), filters]}

    total = await db.documents.count_documents(query)
    cursor = await db.documents.aggregate([
        {"$match": query},
        # El folio desempata: sin él, una fila podría repetirse entre páginas.
        {"$sort": {"due_date": 1, "folio": 1}},
        {"$skip": (page - 1) * page_size},
        {"$limit": page_size},
        # Después de paginar: busca 20 subcontratistas, no 5.000.
        *JOIN_SUBCONTRACTOR,
    ])
    rows = await cursor.to_list()
    return DocumentPage(
        items=[to_document(row) for row in rows],
        total=total,
        page=page,
        pages=max(1, -(-total // page_size)),
    )


@router.get("/{folio}")
async def get_document(folio: int, user: CurrentUser, db: Db) -> DocumentOut:
    return await find_document(db, user, folio)


@router.patch("/{folio}/status")
async def change_status(folio: int, body: StatusIn, user: CurrentUser, db: Db) -> DocumentOut:
    # Permiso, regla y cambio van en una sola operación atómica.
    result = await db.documents.update_one(
        {"$and": [scope_filter(user), {"folio": folio, "status": {"$ne": "expired"}}]},
        {"$set": {
            "status": body.status,
            "reviewed_by": user["_id"],
            "reviewed_at": datetime.now(timezone.utc),
        }},
    )
    document = await find_document(db, user, folio)
    if result.matched_count == 0:
        raise HTTPException(status_code=409, detail="Un documento vencido no puede cambiar de estado")
    return document