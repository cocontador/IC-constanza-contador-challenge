from datetime import date, datetime, timezone
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Query

from app.deps import CurrentUser, Db
from app.permissions import scope_filter
from app.queries import JOIN_SUBCONTRACTOR, to_document
from app.schemas import DocumentOut, DocumentPage, DocumentType, Status, StatusIn
from app.search import build_query

router = APIRouter(prefix="/documents")

# MongoDB no admite enteros de más de 8 bytes: un folio enorme responde 422, no 500.
Folio = Annotated[int, Path(ge=1, le=10**15)]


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
    q: Annotated[str | None, Query(max_length=100)] = None,
    status: Status | None = None,
    type: DocumentType | None = None,
    subcontractor_id: str | None = None,
    due_from: date | None = None,
    due_to: date | None = None,
    page: Annotated[int, Query(ge=1, le=100_000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> DocumentPage:
    query = await build_query(
        db,
        user,
        q=q,
        status=status,
        type=type,
        subcontractor_id=subcontractor_id,
        due_from=due_from,
        due_to=due_to,
    )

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
async def get_document(folio: Folio, user: CurrentUser, db: Db) -> DocumentOut:
    return await find_document(db, user, folio)


@router.patch("/{folio}/status")
async def change_status(folio: Folio, body: StatusIn, user: CurrentUser, db: Db) -> DocumentOut:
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