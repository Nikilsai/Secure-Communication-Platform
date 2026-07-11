"""add secure file transfer records

Revision ID: d5e1a4f87c32
Revises: b13e9f2c0110
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "d5e1a4f87c32"
down_revision = "b13e9f2c0110"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "secure_files",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("conversation_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("sender_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("receiver_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_filename", sa.String(length=255), nullable=False, unique=True),
        sa.Column("mime_type", sa.String(length=127), nullable=False),
        sa.Column("file_size", sa.BigInteger(), nullable=False),
        sa.Column("encrypted_file_path", sa.String(length=1024), nullable=False, unique=True),
        sa.Column("sender_encrypted_key", sa.Text(), nullable=False),
        sa.Column("receiver_encrypted_key", sa.Text(), nullable=False),
        sa.Column("iv", sa.Text(), nullable=False),
        sa.Column("upload_time", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_secure_files_conversation_id", "secure_files", ["conversation_id"])


def downgrade() -> None:
    op.drop_index("ix_secure_files_conversation_id", table_name="secure_files")
    op.drop_table("secure_files")
