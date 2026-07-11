"""add conversations and messages

Revision ID: 7dccd42b4616
Revises: 1704499cebf2
Create Date: 2026-07-09 17:20:06.564535

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7dccd42b4616'
down_revision: Union[str, Sequence[str], None] = '1704499cebf2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    op.create_table(
        "conversations",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user1_id", sa.UUID(), nullable=False),
        sa.Column("user2_id", sa.UUID(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["user1_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user2_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "messages",

        sa.Column("id", sa.UUID(), nullable=False),

        sa.Column(
            "conversation_id",
            sa.UUID(),
            nullable=False,
        ),

        sa.Column(
            "sender_id",
            sa.UUID(),
            nullable=False,
        ),

        sa.Column(
            "receiver_id",
            sa.UUID(),
            nullable=False,
        ),

        sa.Column(
            "encrypted_message",
            sa.Text(),
            nullable=False,
        ),

        sa.Column(
            "sender_encrypted_key",
            sa.Text(),
            nullable=False,
        ),

        sa.Column(
            "receiver_encrypted_key",
            sa.Text(),
            nullable=False,
        ),

        sa.Column(
            "iv",
            sa.Text(),
            nullable=False,
        ),

        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
        ),

        sa.ForeignKeyConstraint(
            ["conversation_id"],
            ["conversations.id"],
            ondelete="CASCADE",
        ),

        sa.ForeignKeyConstraint(
            ["sender_id"],
            ["users.id"],
            ondelete="CASCADE",
        ),

        sa.ForeignKeyConstraint(
            ["receiver_id"],
            ["users.id"],
            ondelete="CASCADE",
        ),

        sa.PrimaryKeyConstraint("id"),
    )
    # ### end Alembic commands ###

def downgrade() -> None:
    op.drop_table("messages")
    op.drop_table("conversations")
