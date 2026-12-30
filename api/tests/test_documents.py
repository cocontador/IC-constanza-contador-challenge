"""Un error aquí muestra o modifica documentos ajenos."""

import pytest

from tests.conftest import ADMIN, REVIEWER


def test_reviewer_never_sees_documents_out_of_scope(client, login):
    reviewer = login(REVIEWER)

    def get(path: str):
        return client.get(path, headers=reviewer)

    page = get("/api/documents").json()
    assert [d["folio"] for d in page["items"]] == [1, 2]
    assert page["total"] == 2

    # Filtrar por un subcontratista ajeno no reemplaza el permiso.
    assert get("/api/documents?subcontractor_id=ajeno").json()["total"] == 0
    # Un documento ajeno responde igual que uno inexistente.
    assert get("/api/documents/3").json() == get("/api/documents/999").json()
    assert get("/api/documents/3").status_code == 404

    assert [s["id"] for s in get("/api/subcontractors").json()] == ["propio"]

    summary = get("/api/summary").json()
    assert (summary["total"], summary["pending"]) == (2, 1)
    assert summary["by_status"] == {"pending": 1, "approved": 0, "rejected": 0, "expired": 1}
    assert [(s["id"], s["count"]) for s in summary["top_subcontractors"]] == [("propio", 1)]


def test_admin_sees_everything(client, login):
    admin = login(ADMIN)

    assert client.get("/api/documents", headers=admin).json()["total"] == 5
    summary = client.get("/api/summary", headers=admin).json()
    assert (summary["total"], summary["pending"]) == (5, 2)
    assert [(s["id"], s["count"]) for s in summary["top_subcontractors"]] == [("ajeno", 2), ("propio", 1)]


def test_reviewer_cannot_change_a_document_out_of_scope(client, login, db):
    response = client.patch(
        "/api/documents/3/status", json={"status": "approved"}, headers=login(REVIEWER)
    )

    assert response.status_code == 404
    assert db.documents.find_one({"folio": 3})["status"] == "pending"


@pytest.mark.parametrize("status", ["approved", "rejected"])
def test_reviewing_a_document_updates_the_summary(client, login, db, status):
    reviewer = login(REVIEWER)

    response = client.patch("/api/documents/1/status", json={"status": status}, headers=reviewer)

    assert response.status_code == 200
    assert response.json()["status"] == status
    assert db.documents.find_one({"folio": 1})["reviewed_by"] == "u2"
    assert client.get("/api/summary", headers=reviewer).json()["pending"] == 0


def test_expired_documents_cannot_be_reviewed(client, login, db):
    response = client.patch(
        "/api/documents/2/status", json={"status": "approved"}, headers=login(ADMIN)
    )

    assert response.status_code == 409
    assert db.documents.find_one({"folio": 2})["status"] == "expired"


def test_pages_do_not_repeat_or_skip_documents(client, login):
    """Todos vencen el mismo día: sin desempate por folio, el orden no sería estable."""
    admin = login(ADMIN)
    folios = []
    for page in (1, 2, 3):
        data = client.get(f"/api/documents?page={page}&page_size=2", headers=admin).json()
        assert data["pages"] == 3
        folios += [d["folio"] for d in data["items"]]

    assert folios == [1, 2, 3, 4, 5]


def test_search_finds_by_folio_name_or_rut_within_scope(client, login, db):
    db.subcontractors.update_one({"_id": "propio"}, {"$set": {"name": "Climatización Ñuble SpA"}})
    admin, reviewer = login(ADMIN), login(REVIEWER)

    def search(text: str, session: dict) -> list[int]:
        response = client.get("/api/documents", params={"q": text}, headers=session)
        return [d["folio"] for d in response.json()["items"]]

    assert search("climatizacion nuble", admin) == [1, 2]  # sin tildes ni ñ
    assert search("76.123.456-0", admin) == [1, 2]  # RUT con puntos
    assert search("3", reviewer) == []  # folio ajeno
    assert search("Ajeno", reviewer) == []
    assert search("Ajeno", admin) == [3, 4, 5]
    assert search("*", admin) == []  # el texto se busca literal, no como patrón


def test_filters_by_type_and_due_date_can_be_combined(client, login, db):
    db.documents.update_one({"folio": 1}, {"$set": {"type": "payslip", "due_date": "2027-03-01"}})
    db.documents.update_one({"folio": 3}, {"$set": {"type": "payslip", "due_date": "2027-03-31"}})
    admin = login(ADMIN)

    def folios(**filters) -> list[int]:
        response = client.get("/api/documents", params=filters, headers=admin)
        return [d["folio"] for d in response.json()["items"]]

    assert folios(type="payslip") == [1, 3]
    # Los dos extremos del rango se incluyen.
    assert folios(due_from="2027-03-01", due_to="2027-03-31") == [1, 3]
    assert folios(type="payslip", due_to="2027-03-30") == [1]
    assert client.get("/api/documents?due_from=31-01-2027", headers=admin).status_code == 422


@pytest.mark.parametrize("filters", [
    {},
    {"q": "Ajeno"},
    {"q": "77.654.321-7"},
    {"q": "3"},
    {"q": "a"},
    {"status": "pending"},
    {"status": "rejected"},
    {"type": "F30"},
    {"subcontractor_id": "ajeno"},
    {"due_from": "2020-01-01", "due_to": "2030-12-31"},
    {"q": "Ltda", "status": "expired", "type": "F30", "subcontractor_id": "ajeno"},
])
def test_no_filter_lets_the_reviewer_out_of_scope(client, login, filters):
    """El revisor recibe lo mismo que el admin, menos todo lo ajeno. Ni una fila más."""

    def items(email: str) -> list[dict]:
        page = client.get("/api/documents", params=filters, headers=login(email)).json()
        assert page["total"] == len(page["items"])  # el total tampoco delata lo ajeno
        return page["items"]

    allowed = [d for d in items(ADMIN) if d["subcontractor"]["id"] == "propio"]
    assert items(REVIEWER) == allowed
