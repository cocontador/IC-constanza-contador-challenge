"""Único lugar donde se decide qué puede ver cada perfil."""


def scope_filter(user: dict, field: str = "subcontractor_id") -> dict:
    """Filtro de MongoDB con el alcance del usuario. Combinar siempre con $and."""
    if user["role"] == "admin":
        return {}
    # Un rol desconocido o sin subcontratistas asignados no ve nada.
    return {field: {"$in": user.get("subcontractor_ids", [])}}