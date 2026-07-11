from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.encoders import jsonable_encoder
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.core.config import ENCRYPTED_FILE_STORAGE_DIR
from app.database.dependencies import get_db
from app.models.file import SecureFile
from app.models.user import User
from app.realtime import manager
from app.schemas.file import SecureFileResponse
from app.services.file_service import FileService

router = APIRouter(tags=["Secure Files"])


@router.post("/conversations/{conversation_id}/files", response_model=SecureFileResponse, status_code=201)
async def upload_file(
    conversation_id: UUID, receiver_id: UUID = Form(...), original_filename: str = Form(...),
    mime_type: str = Form(...), file_size: int = Form(...), sender_encrypted_key: str = Form(...),
    receiver_encrypted_key: str = Form(...), iv: str = Form(...), encrypted_file: UploadFile = File(...),
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user),
):
    try:
        secure_file = await FileService.save_encrypted_file(
            db, conversation_id, current_user.id, receiver_id, encrypted_file, original_filename,
            mime_type, file_size, sender_encrypted_key, receiver_encrypted_key, iv,
            Path(ENCRYPTED_FILE_STORAGE_DIR),
        )
        await manager.broadcast([secure_file.sender_id, secure_file.receiver_id], {
            "type": "file", "file": jsonable_encoder(secure_file),
        })
        return secure_file
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get("/conversations/{conversation_id}/files", response_model=list[SecureFileResponse])
def list_files(conversation_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        from app.services.chat_service import ChatService
        ChatService.get_messages(db, conversation_id, current_user.id)
        return db.query(SecureFile).filter(SecureFile.conversation_id == conversation_id).order_by(SecureFile.upload_time.asc()).all()
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get("/files/{file_id}", response_model=SecureFileResponse)
def get_file_metadata(file_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        return FileService.get_file_for_user(db, file_id, current_user.id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get("/files/{file_id}/download")
def download_encrypted_file(file_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        secure_file = FileService.get_file_for_user(db, file_id, current_user.id)
        path = Path(secure_file.encrypted_file_path)
        if not path.is_file():
            raise HTTPException(status_code=410, detail="Encrypted file is no longer available.")
        return FileResponse(path, media_type="application/octet-stream", filename=secure_file.stored_filename)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
