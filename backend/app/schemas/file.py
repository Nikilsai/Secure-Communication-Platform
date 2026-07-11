from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class SecureFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    conversation_id: UUID
    sender_id: UUID
    receiver_id: UUID
    original_filename: str
    mime_type: str
    file_size: int
    sender_encrypted_key: str
    receiver_encrypted_key: str
    iv: str
    upload_time: datetime
