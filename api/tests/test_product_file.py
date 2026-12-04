import base64
import io
from decimal import Decimal

import pytest
from openpyxl import Workbook

from app.core.errors import Invalid
from app.products.file_import import parse
from tests.conftest import auth_header, join_store, make_product


def _b64(raw: bytes) -> str:
    return base64.b64encode(raw).decode()


def _csv(text: str) -> str:
    return _b64(text.encode())


def _xlsx(rows: list[list[object]]) -> bytes:
    book = Workbook()
    sheet = book.active
    assert sheet is not None
    for row in rows:
        sheet.append(row)
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def _rid(n: int = 1) -> str:
    return f"file-test-{n:04d}"


def test_parse_csv_reads_columns_in_any_order():
    rows = parse(
        b"Qty,Item,Presyo,Unit,Category\n10,Portland Cement,\xe2\x82\xb1250.50,Bags,cement\n"
    )
    assert len(rows) == 1
    r = rows[0]
    assert (r.name, r.category, r.base_unit) == ("Portland Cement", "Cement", "bag")
    assert r.qty == Decimal("10.000")
    assert r.cost_centavos == 25050
    assert r.price_centavos is None
    assert r.error is None


def test_parse_xlsx_and_defaults():
    rows = parse(_xlsx([["Name", "Qty"], ["Hollow Block 4", 25], [None, None], ["Sand", None]]))
    assert [r.name for r in rows] == ["Hollow Block 4", "Sand"]
    assert rows[0].qty == Decimal("25.000")
    assert rows[1].qty is None
    assert all(r.category == "Others" and r.base_unit == "pc" for r in rows)


def test_parse_lists_missing_columns():
    rows = parse(
        b"name,category,unit,qty,cost,selling price\nA,Cement,bag,1,8,10\nB,,,,,\nC,Steel,pc,,4,5\n"
    )
    every = ["Category", "Unit", "Qty", "Cost", "Selling price"]
    assert [r.missing for r in rows] == [[], every, ["Qty"]]
    assert parse(b"name\nA\n")[0].missing == every


def test_parse_cost_and_selling_columns():
    r = parse(b"name,puhunan,srp\nA,80,95\n")[0]
    assert (r.cost_centavos, r.price_centavos) == (8000, 9500)
    r = parse(b"name,cost,price\nA,80,95\n")[0]
    assert (r.cost_centavos, r.price_centavos) == (8000, 9500)
    r = parse(b"name,price\nA,80\n")[0]
    assert (r.cost_centavos, r.price_centavos) == (8000, None)


def test_parse_semicolon_csv_and_blank_rows():
    rows = parse(b"\nname;qty\nNail 2in;1,5\n;\n")
    assert len(rows) == 1
    assert rows[0].name == "Nail 2in"
    assert rows[0].qty == Decimal("15.000")


def test_parse_unknown_category_becomes_others():
    rows = parse(b"name,category\nA,Hardware\nB,\nC,steel\n")
    assert [r.category for r in rows] == ["Others", "Others", "Steel"]
    assert all(r.error is None for r in rows)


def test_parse_row_errors_are_per_row():
    rows = parse(b"name,qty,price\nA,abc,10\nB,-1,10\nC,1,xyz\nA,1,1\nD,1.2345,1\n")
    assert [r.error for r in rows] == [
        "Qty is not a number",
        "Qty can't be negative",
        "Cost is not a number",
        "Duplicate name",
        "Qty can have at most 3 decimals",
    ]


@pytest.mark.parametrize(
    "raw, message",
    [
        (b"qty,price\n1,2\n", 'No "Name" column'),
        (b"\n\n", "The file is empty"),
        (b"name\n\n", "No products found"),
        (b"PK\x03\x04garbage", "Could not open this Excel file"),
    ],
)
def test_parse_whole_file_errors(raw, message):
    with pytest.raises(Invalid, match=message):
        parse(raw)


def test_parse_row_limit():
    body = "name\n" + "".join(f"item {i}\n" for i in range(501))
    with pytest.raises(Invalid, match="Too many rows"):
        parse(body.encode())


def test_parse_stops_on_very_long_files():
    body = "name\n" + "\n" * 6000 + "late item\n"
    with pytest.raises(Invalid, match="too long"):
        parse(body.encode())


def test_xlsx_uses_safe_xml_parser():
    import openpyxl.xml

    assert openpyxl.xml.DEFUSEDXML is True


def test_read_marks_existing_and_archived(api, manager):
    make_product(api, manager, name="Cement")
    old = make_product(api, manager, name="Old Paint", category="Paint", base_unit="can")
    assert api.post(f"/products/{old['id']}/archive", headers=manager).status_code == 200
    res = api.post(
        "/products/file/read",
        json={"data": _csv("name,qty\ncement,1\nold paint,2\nNew Item,3\nBad,x\n")},
        headers=manager,
    )
    assert res.status_code == 200, res.text
    assert [r["status"] for r in res.json()["rows"]] == ["exists", "archived", "new", "error"]
    assert res.json()["rows"][2]["row"] == 4


def test_read_rejects_bad_base64_and_big_files(api, manager):
    res = api.post("/products/file/read", json={"data": "not base64!!"}, headers=manager)
    assert res.status_code == 422
    big = _b64(b"name\n" + b"x" * (513 * 1024))
    res = api.post("/products/file/read", json={"data": big}, headers=manager)
    assert res.status_code == 422
    assert "too big" in res.text


def _save(api, headers, rows, rid=None):
    return api.post(
        "/products/file",
        json={"client_request_id": rid or _rid(), "rows": rows},
        headers=headers,
    )


def test_save_puts_selling_price_on_product_and_cost_on_stock_in(api, manager):
    res = _save(
        api,
        manager,
        [
            {
                "name": "Cement",
                "category": "Cement",
                "base_unit": "bag",
                "qty": "10",
                "cost_centavos": 23000,
                "price_centavos": 25000,
            },
            {"name": "Sand", "base_unit": "cu.m"},
        ],
    )
    assert res.status_code == 201, res.text
    out = res.json()
    assert (out["created"], out["stocked"], out["skipped"]) == (2, 1, [])
    items = {p["name"]: p for p in api.get("/products", headers=manager).json()["items"]}
    assert items["Cement"]["price_centavos"] == 25000
    assert Decimal(items["Cement"]["stock_qty"]) == 10
    assert items["Sand"]["price_centavos"] is None
    assert Decimal(items["Sand"]["stock_qty"]) == 0
    txn = api.get(f"/transactions/{out['transaction_id']}", headers=manager).json()
    assert txn["type"] == "stock_in"
    assert txn["items"][0]["unit_price_centavos"] == 23000
    assert txn["total_centavos"] == 230000


def test_save_cost_only_leaves_product_without_price(api, manager):
    res = _save(
        api,
        manager,
        [{"name": "Rebar 10mm", "base_unit": "pc", "qty": "5", "cost_centavos": 18000}],
    )
    assert res.status_code == 201, res.text
    product = api.get("/products", headers=manager).json()["items"][0]
    assert product["price_centavos"] is None
    txn = api.get(f"/transactions/{res.json()['transaction_id']}", headers=manager).json()
    assert txn["items"][0]["unit_price_centavos"] == 18000


def test_save_skips_existing_and_repeat_is_safe(api, manager):
    make_product(api, manager, name="Cement")
    rows = [{"name": "cement", "qty": "3"}, {"name": "Gravel", "qty": "2"}]
    first = _save(api, manager, rows, rid=_rid(7))
    assert first.status_code == 201, first.text
    assert first.json()["skipped"] == [{"name": "cement", "reason": "exists"}]
    again = _save(api, manager, rows, rid=_rid(7))
    assert again.status_code == 201
    assert again.json()["transaction_id"] == first.json()["transaction_id"]
    products = {p["name"]: p for p in api.get("/products", headers=manager).json()["items"]}
    assert Decimal(products["Gravel"]["stock_qty"]) == 2
    assert Decimal(products["Cement"]["stock_qty"]) == 0


def test_save_rejects_duplicate_names(api, manager):
    res = _save(api, manager, [{"name": "A"}, {"name": "a"}])
    assert res.status_code == 422


def test_members_cannot_use_file_import(api, manager):
    member = join_store(api, manager, "member")
    assert (
        api.post(
            "/products/file/read", json={"data": _csv("name\nA\n")}, headers=member
        ).status_code
        == 403
    )
    assert _save(api, member, [{"name": "A"}]).status_code == 403


def test_file_import_stays_in_own_store(api, signup):
    a = auth_header(signup(email="a@example.com", store_name="A")["access_token"])
    b = auth_header(signup(email="b@example.com", store_name="B")["access_token"])
    make_product(api, b, name="Cement")
    rows = api.post("/products/file/read", json={"data": _csv("name\nCement\n")}, headers=a).json()[
        "rows"
    ]
    assert rows[0]["status"] == "new"
    assert _save(api, a, [{"name": "Cement", "qty": "1"}]).status_code == 201
    assert len(api.get("/products", headers=b).json()["items"]) == 1
    assert Decimal(api.get("/products", headers=b).json()["items"][0]["stock_qty"]) == 0


def test_template_has_headers_and_no_products():
    from app.products.template import build

    with pytest.raises(Invalid, match="No products found"):
        parse(build())


def test_template_filled_in_is_read():
    from openpyxl import load_workbook

    from app.products.template import build

    book = load_workbook(io.BytesIO(build()))
    book["Products"].append(["Hollow Block 4", "Cement", "pc", 100, 12, 14])
    out = io.BytesIO()
    book.save(out)
    rows = parse(out.getvalue())
    assert [(r.name, r.category, r.qty, r.cost_centavos, r.price_centavos) for r in rows] == [
        ("Hollow Block 4", "Cement", Decimal("100.000"), 1200, 1400)
    ]


def test_template_file_matches_builder():
    from pathlib import Path

    from openpyxl import load_workbook

    path = Path(__file__).parents[2] / "web/public/templates/sukat-products.xlsx"
    book = load_workbook(path)
    assert book.sheetnames == ["Products", "Example"]
    assert [c.value for c in book["Products"][1]] == [
        "Name",
        "Category",
        "Unit",
        "Qty",
        "Cost",
        "Selling price",
    ]
