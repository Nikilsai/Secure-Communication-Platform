from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class MessageCreate(BaseModel):

    receiver_id: UUID

    encrypted_message: str

    sender_encrypted_key: str

    receiver_encrypted_key: str

    iv: str


class MessageResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: UUID

    conversation_id: UUID

    sender_id: UUID

    receiver_id: UUID

    encrypted_message: str

    sender_encrypted_key: str

    receiver_encrypted_key: str

    iv: str

    created_at: datetime

    read_at: datetime | None
