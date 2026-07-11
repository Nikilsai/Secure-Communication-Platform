import os
from pathlib import Path
from uuid import UUID, uuid4

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.models.file import SecureFile
from app.services.chat_service import ChatService

MAX_FILE_SIZE = 50 * 1024 * 1024
CHUNK_SIZE = 1024 * 1024
ALLOWED_MIME_TYPES = {
    "application/pdf", "application/zip", "application/x-zip-compressed",
    "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain", "video/mp4", "video/webm", "video/quicktime",
    "audio/mpeg", "audio/wav", "audio/ogg", "audio/webm", "audio/mp4",
}


class FileService:
    @staticmethod
    def is_allowed_mime_type(mime_type: str) -> bool:
        return mime_type.startswith("image/") or mime_type in ALLOWED_MIME_TYPES

    @staticmethod
    def get_file_for_user(db: Session, file_id: UUID, user_id: UUID) -> SecureFile:
        secure_file = db.get(SecureFile, file_id)
        if secure_file is None:
            raise ValueError("File not found.")
        if user_id not in (secure_file.sender_id, secure_file.receiver_id):
            raise PermissionError("Access denied.")
        return secure_file

    @staticmethod
    async def save_encrypted_file(
        db: Session, conversation_id: UUID, sender_id: UUID, receiver_id: UUID,
        encrypted_file: UploadFile, original_filename: str, mime_type: str,
        file_size: int, sender_encrypted_key: str, receiver_encrypted_key: str,
        iv: str, storage_dir: Path,
    ) -> SecureFile:
        conversation = ChatService.get_conversation(db, conversation_id)
        if conversation is None:
            raise ValueError("Conversation not found.")
        if sender_id not in (conversation.user1_id, conversation.user2_id) or receiver_id == sender_id:
            raise PermissionError("Invalid conversation participant.")
        if receiver_id not in (conversation.user1_id, conversation.user2_id):
            raise PermissionError("Invalid receiver.")
        if not original_filename or Path(original_filename).name != original_filename:
            raise ValueError("Invalid filename.")
        if not FileService.is_allowed_mime_type(mime_type):
            raise ValueError("Unsupported file type.")
        if not 0 < file_size <= MAX_FILE_SIZE:
            raise ValueError("Files must be between 1 byte and 50 MB.")
        if not all((sender_encrypted_key, receiver_encrypted_key, iv)):
            raise ValueError("Encryption metadata is required.")

        storage_dir.mkdir(parents=True, exist_ok=True)
        stored_filename = f"{uuid4().hex}.bin"
        target_path = storage_dir / stored_filename
        bytes_written = 0
        try:
            with target_path.open("xb") as destination:
                while chunk := await encrypted_file.read(CHUNK_SIZE):
                    bytes_written += len(chunk)
                    if bytes_written > MAX_FILE_SIZE + 16:
                        raise ValueError("Encrypted file exceeds the allowed size.")
                    destination.write(chunk)
            if bytes_written < 17:
                raise ValueError("Encrypted file is corrupted.")
            secure_file = SecureFile(
                conversation_id=conversation_id, sender_id=sender_id, receiver_id=receiver_id,
                original_filename=original_filename, stored_filename=stored_filename,
                mime_type=mime_type, file_size=file_size, encrypted_file_path=str(target_path),
                sender_encrypted_key=sender_encrypted_key, receiver_encrypted_key=receiver_encrypted_key,
                iv=iv,
            )
            db.add(secure_file)
            db.commit()
            db.refresh(secure_file)
            return secure_file
        except Exception:
            db.rollback()
            if target_path.exists():
                target_path.unlink()
            raise
        finally:
            await encrypted_file.close()
