from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.deps import CurrentMember
from app.core.errors import AppError, Conflict
from app.inventory.schemas import TransactionIn, TransactionLineIn
from app.inventory.stock_service import find_existing, save_transaction
from app.products import file_import
from app.products.constants import LOW_STOCK_DEFAULT
from app.products.models import Product
from app.products.schemas import (
    FileReadIn,
    FileReadOut,
    FileRowOut,
    FileSaveIn,
    FileSaveOut,
    FileSkipped,
)


def _names(db: Session, store_id: UUID) -> dict[str, bool]:
    rows = db.execute(
        select(func.lower(Product.name), Product.archived).where(
            Product.store_id == store_id, Product.deleted_at.is_(None)
        )
    )
    return {name: archived for name, archived in rows}


def read_file(db: Session, store_id: UUID, body: FileReadIn) -> FileReadOut:
    parsed = file_import.parse(file_import.decode(body.data))
    names = _names(db, store_id)
    out: list[FileRowOut] = []
    for r in parsed:
        archived = names.get(r.name.lower())
        if r.error:
            status, message = "error", r.error
        elif archived is True:
            status, message = "archived", "Archived product with this name"
        elif archived is False:
            status, message = "exists", "Already in your products"
        else:
            status, message = "new", None
        out.append(
            FileRowOut(
                row=r.row,
                name=r.name,
                category=r.category,
                base_unit=r.base_unit,
                qty=r.qty,
                price_centavos=r.price_centavos,
                status=status,
                message=message,
                warning=r.warning,
            )
        )
    return FileReadOut(rows=out)


def save_file(db: Session, current: CurrentMember, body: FileSaveIn) -> FileSaveOut:
    sid = current.store_id
    done = find_existing(db, sid, body.client_request_id)
    if done is not None:
        return FileSaveOut(created=0, stocked=len(done.items), skipped=[], transaction_id=done.id)

    names = _names(db, sid)
    selling = body.price_kind == "selling"
    skipped: list[FileSkipped] = []
    lines: list[TransactionLineIn] = []
    created = 0
    try:
        for row in body.rows:
            archived = names.get(row.name.lower())
            if archived is not None:
                reason = "archived" if archived else "exists"
                skipped.append(FileSkipped(name=row.name, reason=reason))
                continue
            product = Product(
                store_id=sid,
                name=row.name,
                category=row.category,
                base_unit=row.base_unit,
                price_centavos=row.price_centavos if selling else None,
                low_stock_level=LOW_STOCK_DEFAULT,
            )
            db.add(product)
            db.flush()
            created += 1
            if row.qty:
                lines.append(
                    TransactionLineIn(
                        product_id=product.id,
                        qty=row.qty,
                        unit=row.base_unit,
                        unit_price_centavos=None if selling else row.price_centavos,
                    )
                )
        if not lines:
            db.commit()
            return FileSaveOut(created=created, stocked=0, skipped=skipped, transaction_id=None)
        txn = TransactionIn(client_request_id=body.client_request_id, type="stock_in", lines=lines)
        result = save_transaction(db, current, txn)
    except IntegrityError:
        db.rollback()
        raise Conflict("Some of these products were just added. Upload the file again.") from None
    except AppError:
        db.rollback()
        raise
    return FileSaveOut(
        created=created,
        stocked=len(lines),
        skipped=skipped,
        transaction_id=result.transaction.id,
    )
