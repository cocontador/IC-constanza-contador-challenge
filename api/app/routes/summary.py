import asyncio

from fastapi import APIRouter

from app.deps import CurrentUser, Db
from app.permissions import scope_filter
from app.queries import JOIN_SUBCONTRACTOR, to_subcontractor
from app.schemas import SubcontractorOut, SummaryOut, TopSubcontractor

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


@router.get("/summary")
async def get_summary(user: CurrentUser, db: Db) -> SummaryOut:
    scope = scope_filter(user)
    total, pending, top = await asyncio.gather(
        db.documents.count_documents(scope),
        db.documents.count_documents({"$and": [scope, {"status": "pending"}]}),
        find_top_subcontractors(db, scope),
    )
    return SummaryOut(total=total, pending=pending, top_subcontractors=top)


@router.get("/subcontractors")
async def list_subcontractors(user: CurrentUser, db: Db) -> list[SubcontractorOut]:
    """Opciones para el filtro: solo subcontratistas dentro del alcance."""
    rows = await db.subcontractors.find(scope_filter(user, "_id")).sort("name", 1).to_list()
    return [to_subcontractor(row) for row in rows]