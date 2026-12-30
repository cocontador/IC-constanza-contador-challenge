import asyncio
from typing import get_args

from fastapi import APIRouter

from app.deps import CurrentUser, Db
from app.permissions import scope_filter
from app.queries import JOIN_SUBCONTRACTOR, to_subcontractor
from app.schemas import Status, SubcontractorOut, SummaryOut, TopSubcontractor

router = APIRouter()


async def find_top_subcontractors(db: Db, scope: dict) -> list[TopSubcontractor]:
    """Los 5 subcontratistas con más documentos vencidos o rechazados."""
    cursor = await db.documents.aggregate([
        {"$match": {"$and": [scope, {"status": {"$in": ["expired", "rejected"]}}]}},
        {"$group": {"_id": "$subcontractor_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1, "_id": 1}},
        {"$limit": 5},
        {"$project": {"subcontractor_id": "$_id", "count": 1}},
        *JOIN_SUBCONTRACTOR,
    ])
    return [
        TopSubcontractor(**to_subcontractor(row["subcontractor"]).model_dump(), count=row["count"])
        for row in await cursor.to_list()
    ]


async def count_by_status(db: Db, scope: dict) -> dict[str, int]:
    """Cantidad de documentos en cada estado. Incluye los que están en cero."""
    cursor = await db.documents.aggregate([
        {"$match": scope},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
    ])
    counts = {row["_id"]: row["count"] for row in await cursor.to_list()}
    return {status: counts.get(status, 0) for status in get_args(Status)}


@router.get("/summary")
async def get_summary(user: CurrentUser, db: Db) -> SummaryOut:
    scope = scope_filter(user)
    by_status, top = await asyncio.gather(
        count_by_status(db, scope),
        find_top_subcontractors(db, scope),
    )
    return SummaryOut(
        total=sum(by_status.values()),
        pending=by_status["pending"],
        by_status=by_status,
        top_subcontractors=top,
    )


@router.get("/subcontractors")
async def list_subcontractors(user: CurrentUser, db: Db) -> list[SubcontractorOut]:
    """Opciones para el filtro: solo subcontratistas dentro del alcance."""
    rows = await db.subcontractors.find(scope_filter(user, "_id")).sort("name", 1).to_list()
    return [to_subcontractor(row) for row in rows]