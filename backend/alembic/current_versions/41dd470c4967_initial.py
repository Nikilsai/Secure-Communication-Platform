"""initial schema already applied to the existing database

Revision ID: 41dd470c4967
Revises:
"""
from alembic import op
import sqlalchemy as sa

revision = "41dd470c4967"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table("users", sa.Column("id", sa.UUID(), primary_key=True), sa.Column("username", sa.String(50), nullable=False), sa.Column("email", sa.String(255), nullable=False), sa.Column("password_hash", sa.String(255), nullable=False), sa.Column("profile_picture", sa.String(500)), sa.Column("bio", sa.String(255)), sa.Column("role", sa.String(20), nullable=False), sa.Column("created_at", sa.DateTime(), nullable=False), sa.Column("updated_at", sa.DateTime(), nullable=False))
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_username", "users", ["username"], unique=True)
    op.create_table("conversations", sa.Column("id", sa.UUID(), primary_key=True), sa.Column("user1_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("user2_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")))
    op.create_table("user_keys", sa.Column("id", sa.UUID(), primary_key=True), sa.Column("user_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("public_key", sa.Text(), nullable=False), sa.Column("encrypted_private_key", sa.Text(), nullable=False), sa.Column("salt", sa.Text(), nullable=False), sa.Column("iv", sa.Text(), nullable=False), sa.Column("kdf_algorithm", sa.Text(), nullable=False), sa.Column("kdf_iterations", sa.Integer(), nullable=False), sa.Column("key_version", sa.Integer(), nullable=False), sa.Column("active", sa.Boolean(), nullable=False), sa.Column("created_at", sa.DateTime(), nullable=False))
    op.create_table("user_sessions", sa.Column("id", sa.UUID(), primary_key=True), sa.Column("user_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("refresh_token", sa.String(500), nullable=False), sa.Column("device_name", sa.String(100)), sa.Column("ip_address", sa.String(50)), sa.Column("user_agent", sa.String(500)), sa.Column("expires_at", sa.DateTime(), nullable=False), sa.Column("created_at", sa.DateTime(), nullable=False))
    op.create_table("messages", sa.Column("id", sa.UUID(), primary_key=True), sa.Column("conversation_id", sa.UUID(), sa.ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False), sa.Column("sender_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("receiver_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("encrypted_message", sa.Text(), nullable=False), sa.Column("sender_encrypted_key", sa.Text(), nullable=False), sa.Column("receiver_encrypted_key", sa.Text(), nullable=False), sa.Column("iv", sa.Text(), nullable=False), sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")))


def downgrade() -> None:
    op.drop_table("messages")
    op.drop_table("user_sessions")
    op.drop_table("user_keys")
    op.drop_table("conversations")
    op.drop_index("ix_users_username", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
