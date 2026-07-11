"""add message read receipts

Revision ID: b13e9f2c0110
Revises: 41dd470c4967
"""
from alembic import op
import sqlalchemy as sa

revision = "b13e9f2c0110"
down_revision = "41dd470c4967"
branch_labels = None
depends_on = None


def upgrade() -> None:
    existing_columns = {
        column["name"]
        for column in sa.inspect(op.get_bind()).get_columns("messages")
    }
    if "read_at" not in existing_columns:
        op.add_column(
            "messages",
            sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        )


def downgrade() -> None:
    # The pre-existing deployment may have created this column before Alembic
    # recorded this compatibility revision, so a downgrade must not remove it.
    pass
