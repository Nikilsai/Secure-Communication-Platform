from uuid import UUID

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect, status
from jose import JWTError, jwt
from app.core.config import ALGORITHM, SECRET_KEY
from app.database.database import SessionLocal
from app.models.conversation import Conversation
from app.models.user import User
from app.realtime import manager

router = APIRouter(tags=["Realtime"])


def authenticated_user_id(token: str) -> UUID | None:
    try:
        subject = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM]).get("sub")
        return UUID(subject) if subject else None
    except (JWTError, ValueError):
        return None


def conversation_peer(db, conversation_id: UUID, user_id: UUID) -> UUID | None:
    conversation = db.get(Conversation, conversation_id)
    if not conversation or user_id not in (conversation.user1_id, conversation.user2_id):
        return None
    return conversation.user2_id if conversation.user1_id == user_id else conversation.user1_id


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    user_id = authenticated_user_id(token)
    if user_id is None:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    db = SessionLocal()
    if db.get(User, user_id) is None:
        db.close()
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await manager.connect(user_id, websocket)
    await websocket.send_json({
        "type": "presence_snapshot",
        "user_ids": [str(online_user_id) for online_user_id in manager.connections],
    })
    await manager.broadcast(list(manager.connections), {
        "type": "presence",
        "user_id": str(user_id),
        "online": True,
    })
    try:
        while True:
            try:
                event = await websocket.receive_json()
            except ValueError:
                continue
            if event.get("type") != "typing":
                continue
            try:
                conversation_id = UUID(event["conversation_id"])
            except (KeyError, ValueError):
                continue
            peer_id = conversation_peer(db, conversation_id, user_id)
            if peer_id is not None:
                await manager.send_to_user(peer_id, {
                    "type": "typing",
                    "conversation_id": str(conversation_id),
                    "user_id": str(user_id),
                    "is_typing": bool(event.get("is_typing")),
                })
    except WebSocketDisconnect:
        pass
    finally:
        became_offline = manager.disconnect(user_id, websocket)
        db.close()
        if became_offline:
            await manager.broadcast(list(manager.connections), {
                "type": "presence",
                "user_id": str(user_id),
                "online": False,
            })
