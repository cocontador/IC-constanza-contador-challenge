import asyncio
from datetime import datetime, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.deps import CurrentUser, Db

router = APIRouter()

Status = Literal["pending", "approved", "rejected", "expired"]


class SubcontractorOut(BaseModel):
    id: str
    name: str
    rut: str


class DocumentOut(BaseModel):
    folio: int
    type: str
    due_date: str
    status: Status
    subcontractor: SubcontractorOut


class DocumentPage(BaseModel):
    items: list[DocumentOut]
    total: int
    page: int
    pages: int


def scope_filter(user: dict) -> dict:
    """Documentos que el usuario puede ver. Toda consulta de este archivo parte de aquí."""
    if user["role"] == "admin":
        return {}
    # Un rol desconocido o sin subcontratistas asignados no ve nada.
    return {"subcontractor_id": {"$in": user.get("subcontractor_ids", [])}}


# Agrega los datos del subcontratista a cada documento.
JOIN_SUBCONTRACTOR = [
    {"$lookup": {
        "from": "subcontractors",
        "localField": "subcontractor_id",
        "foreignField": "_id",
        "as": "subcontractor",
    }},
    {"$unwind": "$subcontractor"},
]


def to_subcontractor(row: dict) -> dict:
    return {"id": row["_id"], "name": row["name"], "rut": row["rut"]}


def to_document(row: dict) -> DocumentOut:
    return DocumentOut(**{**row, "subcontractor": to_subcontractor(row["subcontractor"])})


@router.get("/documents")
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
        # folio hace que no se repita una fila entre páginas.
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