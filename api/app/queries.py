"""Piezas de consulta que comparten varias rutas."""

from app.schemas import DocumentOut, SubcontractorOut

# Agrega los datos del subcontratista a cada documento (equivale a un JOIN).
JOIN_SUBCONTRACTOR = [
    {"$lookup": {
        "from": "subcontractors",
        "localField": "subcontractor_id",
        "foreignField": "_id",
        "as": "subcontractor",
    }},
    {"$unwind": "$subcontractor"},
]


def to_subcontractor(row: dict) -> SubcontractorOut:
    return SubcontractorOut(id=row["_id"], name=row["name"], rut=row["rut"])


def to_document(row: dict) -> DocumentOut:
    return DocumentOut(
        folio=row["folio"],
        type=row["type"],
        due_date=row["due_date"],
        status=row["status"],
        subcontractor=to_subcontractor(row["subcontractor"]),
    )