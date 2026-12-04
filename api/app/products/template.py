import io
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.worksheet import Worksheet

from app.products.constants import CATEGORIES

COLUMNS = [
    ("Name", 34),
    ("Category", 18),
    ("Unit", 10),
    ("Qty", 10),
    ("Cost", 12),
    ("Selling price", 14),
]
UNITS = ["pc", "bag", "kg", "m", "ft", "roll", "box", "set", "sheet", "L", "gal", "cu.m"]
EXAMPLE = [
    ["Portland Cement 40kg", "Cement", "bag", 10, 230, 250],
    ["Deformed Bar 10mm", "Steel", "pc", 50, 160, 185],
    ["Common Nail 2in", "Nails & Screws", "kg", 5, 80, 95],
    ["Fine Sand", "Others", "cu.m", None, None, None],
]
ROWS = 500
HEADER_FILL = PatternFill("solid", fgColor="1C1917")
HEADER_FONT = Font(bold=True, color="FFFFFF")
NOTE_FONT = Font(italic=True, color="57534E")


def _header(sheet: Worksheet) -> None:
    for i, (title, width) in enumerate(COLUMNS, start=1):
        cell = sheet.cell(row=1, column=i, value=title)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(vertical="center")
        sheet.column_dimensions[cell.column_letter].width = width
    sheet.row_dimensions[1].height = 22
    sheet.freeze_panes = "A2"


def _rules(sheet: Worksheet) -> None:
    last = ROWS + 1
    category = DataValidation(
        type="list",
        formula1='"' + ",".join(CATEGORIES) + '"',
        allow_blank=True,
        showErrorMessage=True,
        errorTitle="Category",
        error="Pick a category from the list, or leave it blank for Others.",
    )
    category.add(f"B2:B{last}")
    unit = DataValidation(
        type="list", formula1='"' + ",".join(UNITS) + '"', allow_blank=True, showErrorMessage=False
    )
    unit.add(f"C2:C{last}")
    number = DataValidation(
        type="decimal",
        operator="greaterThanOrEqual",
        formula1="0",
        allow_blank=True,
        showErrorMessage=True,
        errorTitle="Number",
        error="Type a number, 0 or more. Leave it blank if you don't know.",
    )
    number.add(f"D2:F{last}")
    for rule in (category, unit, number):
        sheet.add_data_validation(rule)
    for row in range(2, last + 1):
        sheet.cell(row=row, column=4).number_format = "0.###"
        sheet.cell(row=row, column=5).number_format = "#,##0.00"
        sheet.cell(row=row, column=6).number_format = "#,##0.00"


def build() -> bytes:
    book = Workbook()
    products = book.active
    assert products is not None
    products.title = "Products"
    _header(products)
    _rules(products)

    example = book.create_sheet("Example")
    _header(example)
    for row in EXAMPLE:
        example.append(row)
    notes = [
        "Type your products on the Products sheet, one per row.",
        "This Example sheet is not uploaded.",
        "Only Name is required. The other columns can be blank.",
        "Cost is what you paid per unit. Selling price is what you sell it for.",
        "Save the file, then upload it in Sukat: Stock > + > Upload a file.",
    ]
    start = len(EXAMPLE) + 3
    for i, text in enumerate(notes):
        example.cell(row=start + i, column=1, value=text).font = NOTE_FONT

    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


if __name__ == "__main__":
    Path(sys.argv[1]).write_bytes(build())
