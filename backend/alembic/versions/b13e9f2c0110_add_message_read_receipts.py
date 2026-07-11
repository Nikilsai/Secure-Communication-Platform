"""add message read receipts

Revision ID: b13e9f2c0110
Revises: 7dccd42b4616
"""
from alembic import op
import sqlalchemy as sa

revision = "b13e9f2c0110"
down_revision = "7dccd42b4616"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("messages", sa.Column("read_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("messages", "read_at")
