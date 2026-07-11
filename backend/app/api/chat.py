from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database.dependencies import get_db
from app.models.user import User

from app.schemas.conversation import (
    ConversationCreate,
    ConversationResponse,
)

from app.schemas.message import (
    MessageCreate,
    MessageResponse,
)

from app.services.chat_service import ChatService
from app.realtime import manager

router = APIRouter(
    prefix="/conversations",
    tags=["Chats"],
)


@router.post(
    "/",
    response_model=ConversationResponse,
)
def create_conversation(
    data: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if data.user_id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="Cannot create conversation with yourself.",
        )

    try:
        return ChatService.create_or_get_conversation(
            db=db,
            user1_id=current_user.id,
            user2_id=data.user_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get(
    "/",
    response_model=list[ConversationResponse],
)
def get_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return ChatService.get_user_conversations(
        db=db,
        user_id=current_user.id,
    )


@router.post(
    "/{conversation_id}/messages",
    response_model=MessageResponse,
)
async def send_message(
    conversation_id: UUID,
    data: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        message = ChatService.send_message(
            db=db,
            conversation_id=conversation_id,
            sender_id=current_user.id,
            receiver_id=data.receiver_id,
            encrypted_message=data.encrypted_message,
            sender_encrypted_key=data.sender_encrypted_key,
            receiver_encrypted_key=data.receiver_encrypted_key,
            iv=data.iv,
        )
        await manager.broadcast(
            [message.sender_id, message.receiver_id],
            {"type": "message", "message": jsonable_encoder(message)},
        )
        return message
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.delete("/{conversation_id}/messages/{message_id}", status_code=204)
async def delete_message(
    conversation_id: UUID,
    message_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        participant_ids = ChatService.delete_message(db, conversation_id, message_id, current_user.id)
        await manager.broadcast(participant_ids, {
            "type": "message_deleted",
            "conversation_id": str(conversation_id),
            "message_id": str(message_id),
        })
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.post("/{conversation_id}/read")
async def mark_messages_read(
    conversation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        message_ids = ChatService.mark_messages_read(db, conversation_id, current_user.id)
        if message_ids:
            conversation = ChatService.get_conversation(db, conversation_id)
            other_user_id = (
                conversation.user2_id
                if conversation.user1_id == current_user.id
                else conversation.user1_id
            )
            await manager.send_to_user(other_user_id, {
                "type": "messages_read",
                "conversation_id": str(conversation_id),
                "message_ids": [str(message_id) for message_id in message_ids],
            })
        return {"message_ids": message_ids}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get(
    "/{conversation_id}/messages",
    response_model=list[MessageResponse],
)
def get_messages(
    conversation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return ChatService.get_messages(
            db=db,
            conversation_id=conversation_id,
            user_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
