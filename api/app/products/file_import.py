import base64
import binascii
import csv
import io
import re
import zipfile
from collections.abc import Callable, Iterable, Iterator
from dataclasses import dataclass, field
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation
from typing import Any, cast

from openpyxl import load_workbook

from app.core.errors import Invalid
from app.products.constants import CATEGORIES, Category
from app.products.units import normalize_unit

MAX_FILE_BYTES = 512 * 1024
MAX_ROWS = 500
MAX_SCANNED_ROWS = 5000
MAX_NAME = 160
MAX_UNIT = 20
MAX_PRICE_CENTAVOS = 999_999_999
MAX_QTY = Decimal("999999999.999")

OPTIONAL = (
    ("category", "Category"),
    ("unit", "Unit"),
    ("qty", "Qty"),
    ("cost", "Cost"),
    ("sell", "Selling price"),
)

HEADERS: dict[str, set[str]] = {
    "name": {"name", "product", "product name", "item", "item name", "items", "pangalan"},
    "category": {"category", "kategorya", "type"},
    "unit": {"unit", "units", "uom"},
    "qty": {"qty", "quantity", "stock", "stocks", "count", "dami", "bilang"},
    "cost": {"cost", "unit cost", "cost price", "buying price", "capital", "puhunan"},
    "sell": {"selling price", "sell price", "srp", "retail price"},
    "price": {"price", "unit price", "price per unit", "presyo"},
}

CATEGORY_WORDS: dict[str, Category] = {
    **{c.lower(): cast(Category, c) for c in CATEGORIES},
    "nails": "Nails & Screws",
    "screws": "Nails & Screws",
    "nails and screws": "Nails & Screws",
    "lumber": "Wood",
    "plywood": "Wood",
    "rebar": "Steel",
    "pipes": "Plumbing",
    "pipe": "Plumbing",
    "roof": "Roofing",
    "other": "Others",
}


@dataclass
class ParsedRow:
    row: int
    name: str
    category: Category
    base_unit: str
    qty: Decimal | None
    cost_centavos: int | None
    price_centavos: int | None
    error: str | None
    missing: list[str] = field(default_factory=list)


def decode(data: str) -> bytes:
    try:
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError):
        raise Invalid("Could not read the file. Try again.") from None
    if not raw:
        raise Invalid("The file is empty.")
    if len(raw) > MAX_FILE_BYTES:
        raise Invalid("The file is too big. Keep it under 500 KB.")
    return raw


def _xlsx_rows(raw: bytes) -> Iterator[list[Any]]:
    try:
        book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
    except (zipfile.BadZipFile, KeyError, OSError, ValueError):
        raise Invalid("Could not open this Excel file. Save it as .xlsx or .csv.") from None
    try:
        sheet = book.worksheets[0]
        for values in sheet.iter_rows(values_only=True):
            yield list(values)
    finally:
        book.close()


def _csv_rows(raw: bytes) -> Iterator[list[Any]]:
    for encoding in ("utf-8-sig", "cp1252"):
        try:
            text = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        raise Invalid("Could not read the file. Save it as .csv or .xlsx.")
    if "\x00" in text:
        raise Invalid("This is not a CSV or Excel file.")
    try:
        dialect = csv.Sniffer().sniff(text[:4096], delimiters=",;\t")
    except csv.Error:
        dialect = csv.excel
    yield from csv.reader(io.StringIO(text), dialect)


def _rows(raw: bytes) -> Iterator[list[Any]]:
    if raw[:4] == b"PK\x03\x04":
        return _xlsx_rows(raw)
    return _csv_rows(raw)


def _cell(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return re.sub(r"\s+", " ", str(value)).strip()


def _columns(header: list[Any]) -> dict[str, int]:
    found: dict[str, int] = {}
    for i, value in enumerate(header):
        key = _cell(value).lower().rstrip(":")
        for column, words in HEADERS.items():
            if key in words and column not in found:
                found[column] = i
    price = found.pop("price", None)
    if price is not None:
        found.setdefault("cost" if "cost" not in found else "sell", price)
    return found


def _number(text: str) -> Decimal:
    cleaned = re.sub(r"(?i)^(php|₱|p)\s*", "", text).replace(",", "").strip()
    value = Decimal(cleaned)
    if not value.is_finite():
        raise InvalidOperation
    return value


def _price(text: str) -> int | None:
    if not text:
        return None
    value = _number(text)
    if value < 0:
        raise ValueError("Price can't be negative")
    centavos = int((value * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))
    if centavos > MAX_PRICE_CENTAVOS:
        raise ValueError("Price is too big")
    return centavos


def _qty(text: str) -> Decimal | None:
    if not text:
        return None
    value = _number(text)
    if value < 0:
        raise ValueError("Qty can't be negative")
    if value > MAX_QTY:
        raise ValueError("Qty is too big")
    if value != value.quantize(Decimal("0.001")):
        raise ValueError("Qty can have at most 3 decimals")
    return value.quantize(Decimal("0.001"))


def _category(text: str) -> Category:
    return CATEGORY_WORDS.get(text.lower(), "Others")


def _unit(text: str) -> str:
    return normalize_unit(text) or "pc"


def _read[T](fn: Callable[[str], T], text: str, label: str) -> tuple[T | None, str | None]:
    try:
        return fn(text), None
    except InvalidOperation:
        return None, f"{label} is not a number"
    except ValueError as e:
        return None, str(e)


def _get(values: list[Any], cols: dict[str, int], field: str) -> str:
    i = cols.get(field)
    return _cell(values[i]) if i is not None and i < len(values) else ""


def parse(raw: bytes) -> list[ParsedRow]:
    rows: Iterable[list[Any]] = _rows(raw)
    cols: dict[str, int] | None = None
    out: list[ParsedRow] = []
    seen: set[str] = set()
    try:
        for number, values in enumerate(rows, start=1):
            if number > MAX_SCANNED_ROWS:
                raise Invalid(f"The file is too long. Keep it under {MAX_SCANNED_ROWS} rows.")
            if cols is None:
                if not any(_cell(v) for v in values):
                    continue
                cols = _columns(values)
                if "name" not in cols:
                    raise Invalid('No "Name" column. The first row must have the column names.')
                continue
            name = _get(values, cols, "name")
            if not name:
                continue
            if len(out) >= MAX_ROWS:
                raise Invalid(f"Too many rows. Upload at most {MAX_ROWS} products at a time.")
            unit = _unit(_get(values, cols, "unit"))
            row = ParsedRow(
                row=number,
                name=name[:MAX_NAME],
                category=_category(_get(values, cols, "category")),
                base_unit=unit[:MAX_UNIT],
                qty=None,
                cost_centavos=None,
                price_centavos=None,
                error=None,
            )
            row.missing = [label for key, label in OPTIONAL if not _get(values, cols, key)]
            row.qty, qty_error = _read(_qty, _get(values, cols, "qty"), "Qty")
            row.cost_centavos, cost_error = _read(_price, _get(values, cols, "cost"), "Cost")
            row.price_centavos, sell_error = _read(
                _price, _get(values, cols, "sell"), "Selling price"
            )
            row.error = qty_error or cost_error or sell_error
            if len(name) > MAX_NAME and row.error is None:
                row.error = f"Name is longer than {MAX_NAME} letters"
            if len(unit) > MAX_UNIT and row.error is None:
                row.error = f"Unit is longer than {MAX_UNIT} letters"
            key = row.name.lower()
            if key in seen and row.error is None:
                row.error = "Duplicate name"
            seen.add(key)
            out.append(row)
    except csv.Error:
        raise Invalid("Could not read the file. Save it as .csv or .xlsx.") from None
    if cols is None:
        raise Invalid("The file is empty.")
    if not out:
        raise Invalid("No products found under the column names.")
    return out
