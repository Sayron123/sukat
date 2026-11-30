"""Require reconciled inventory before enforcing the stock floor."""

import sqlalchemy as sa

from alembic import op

revision = "0021"
down_revision = "0020"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if op.get_bind().scalar(sa.text("SELECT EXISTS(SELECT 1 FROM products WHERE stock_qty < 0)")):
        raise RuntimeError(
            "Reconcile negative product balances against physical counts using recorded "
            "stock movements before applying migration 0021."
        )
    op.create_check_constraint(op.f("ck_products_stock_nonnegative"), "products", "stock_qty >= 0")


def downgrade() -> None:
    op.drop_constraint(op.f("ck_products_stock_nonnegative"), "products", type_="check")
