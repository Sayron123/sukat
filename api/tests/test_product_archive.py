import uuid

import pytest

from app.products.constants import MAX_BULK_DELETE
from tests.conftest import auth_header, join_store, make_product


def _archive(api, headers, ids):
    return api.post("/products/bulk-archive", json={"ids": ids}, headers=headers)


def _unarchive(api, headers, ids):
    return api.post("/products/bulk-unarchive", json={"ids": ids}, headers=headers)


def _names(api, headers, query=""):
    return [p["name"] for p in api.get(f"/products{query}", headers=headers).json()["items"]]


def test_bulk_archive_hides_products_and_undo_brings_them_back(api, manager):
    a = make_product(api, manager, name="Nail A")
    b = make_product(api, manager, name="Nail B")
    make_product(api, manager, name="Nail C")
    res = _archive(api, manager, [a["id"], b["id"], a["id"]])
    assert res.status_code == 200
    assert sorted(res.json()["ids"]) == sorted([a["id"], b["id"]])
    assert _names(api, manager) == ["Nail C"]
    assert _names(api, manager, "?archived=true") == ["Nail A", "Nail B"]
    assert _unarchive(api, manager, res.json()["ids"]).status_code == 200
    assert _names(api, manager) == ["Nail A", "Nail B", "Nail C"]
    assert _names(api, manager, "?archived=true") == []


def test_bulk_archive_returns_only_the_products_it_changed(api, manager):
    a = make_product(api, manager, name="Nail A")
    b = make_product(api, manager, name="Nail B")
    _archive(api, manager, [a["id"]])
    assert _archive(api, manager, [a["id"], b["id"]]).json() == {"ids": [b["id"]]}
    assert _unarchive(api, manager, [b["id"]]).json() == {"ids": [b["id"]]}
    assert _unarchive(api, manager, [b["id"]]).json() == {"ids": []}


def test_products_with_stock_history_can_be_archived(api, manager):
    product = make_product(api, manager)
    res = api.post(
        "/transactions",
        json={
            "client_request_id": uuid.uuid4().hex,
            "type": "stock_in",
            "lines": [{"product_id": product["id"], "qty": "5", "unit": product["base_unit"]}],
        },
        headers=manager,
    )
    assert res.status_code == 201, res.text
    assert _archive(api, manager, [product["id"]]).json() == {"ids": [product["id"]]}
    archived = api.get("/products?archived=true", headers=manager).json()["items"]
    assert archived[0]["stock_qty"] == "5.000" and archived[0]["archived"] is True


@pytest.mark.parametrize(("role", "code"), [("secretary", 200), ("member", 403)])
def test_managers_and_secretaries_can_bulk_archive(api, manager, role, code):
    product = make_product(api, manager)
    other = join_store(api, manager, role, login="staff@example.com")
    assert _archive(api, other, [product["id"]]).status_code == code
    assert _unarchive(api, other, [product["id"]]).status_code == code


def test_bulk_archive_cannot_reach_another_store(api, signup, manager):
    other = auth_header(signup(email="b@example.com", store_name="B")["access_token"])
    product = make_product(api, other)
    assert _archive(api, manager, [product["id"]]).json() == {"ids": []}
    assert api.get(f"/products/{product['id']}", headers=other).json()["archived"] is False
    api.post(f"/products/{product['id']}/archive", headers=other)
    assert _unarchive(api, manager, [product["id"]]).json() == {"ids": []}
    assert api.get("/products?archived=true", headers=manager).json()["total"] == 0


def test_bulk_archive_needs_sign_in(api):
    assert _archive(api, None, [str(uuid.uuid4())]).status_code == 401


@pytest.mark.parametrize("count", [0, MAX_BULK_DELETE + 1])
def test_bulk_archive_has_size_limits(api, manager, count):
    ids = [str(uuid.uuid4()) for _ in range(count)]
    assert _archive(api, manager, ids).status_code == 422
    assert _unarchive(api, manager, ids).status_code == 422
