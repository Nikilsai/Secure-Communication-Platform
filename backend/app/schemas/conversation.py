from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ConversationCreate(BaseModel):
    user_id: UUID


class ConversationUser(BaseModel):
    id: UUID
    username: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class ConversationResponse(BaseModel):
    id: UUID
    other_user: ConversationUser
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)