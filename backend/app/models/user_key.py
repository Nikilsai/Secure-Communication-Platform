from uuid import uuid4
from datetime import datetime

from sqlalchemy import Integer, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.database import Base


class UserKey(Base):
    __tablename__ = "user_keys"

    id: Mapped[UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    user_id: Mapped[UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
    )

    public_key: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    encrypted_private_key: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    salt: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    iv: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    kdf_algorithm: Mapped[str] = mapped_column(
        Text,
        default="PBKDF2-SHA256",
        nullable=False,
    )

    kdf_iterations: Mapped[int] = mapped_column(
        Integer,
        default=600000,
        nullable=False,
    )

    key_version: Mapped[int] = mapped_column(
        Integer,
        default=1,
    )

    active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
    )

    user = relationship(
        "User",
        back_populates="keys",
    )
