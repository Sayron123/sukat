import sqlalchemy as sa

from alembic import op

revision = "0022"
down_revision = "0021"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("products", sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True))
    op.drop_index("uq_products_store_id_lower_name", table_name="products")
    op.create_index(
        "uq_products_store_id_lower_name",
        "products",
        ["store_id", sa.text("lower(name)")],
        unique=True,
        postgresql_where=sa.text("deleted_at IS NULL"),
    )


def downgrade() -> None:
    if op.get_bind().scalar(
        sa.text("SELECT EXISTS(SELECT 1 FROM products WHERE deleted_at IS NOT NULL)")
    ):
        raise RuntimeError(
            "Deleted products still exist. Their names may clash with live products, so "
            "migration 0022 can't be undone without deciding what to do with them."
        )
    op.drop_index("uq_products_store_id_lower_name", table_name="products")
    op.create_index(
        "uq_products_store_id_lower_name",
        "products",
        ["store_id", sa.text("lower(name)")],
        unique=True,
    )
    op.drop_column("products", "deleted_at")
