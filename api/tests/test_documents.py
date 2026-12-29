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