from uuid import UUID
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, ConfigDict


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class AccountDeleteRequest(BaseModel):
    password: str


class UserUpdate(BaseModel):
    username: str | None = None
    bio: str | None = None
    profile_picture: str | None = None


class KeyUpload(BaseModel):
    public_key: str
    encrypted_private_key: str
    salt: str
    iv: str
    kdf_algorithm: Literal["PBKDF2-SHA256"] = "PBKDF2-SHA256"
    kdf_iterations: Literal[600000] = 600000


class UserKeyResponse(KeyUpload):
    model_config = ConfigDict(from_attributes=True)


class UserResponse(BaseModel):
    id: UUID
    username: str
    email: EmailStr
    bio: str | None
    profile_picture: str | None
    role: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


