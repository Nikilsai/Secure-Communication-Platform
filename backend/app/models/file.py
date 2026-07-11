import uuid

from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.database import Base


class SecureFile(Base):
    __tablename__ = "secure_files"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(UUID(as_uuid=True), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    receiver_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False, unique=True)
    mime_type = Column(String(127), nullable=False)
    file_size = Column(BigInteger, nullable=False)
    encrypted_file_path = Column(String(1024), nullable=False, unique=True)
    sender_encrypted_key = Column(Text, nullable=False)
    receiver_encrypted_key = Column(Text, nullable=False)
    iv = Column(Text, nullable=False)
    upload_time = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    conversation = relationship("Conversation")
    sender = relationship("User", foreign_keys=[sender_id])
    receiver = relationship("User", foreign_keys=[receiver_id])
