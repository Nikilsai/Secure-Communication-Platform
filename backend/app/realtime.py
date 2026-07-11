from collections import defaultdict
from uuid import UUID

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.connections: dict[UUID, set[WebSocket]] = defaultdict(set)

    async def connect(self, user_id: UUID, websocket: WebSocket):
        await websocket.accept()
        self.connections[user_id].add(websocket)

    def disconnect(self, user_id: UUID, websocket: WebSocket) -> bool:
        sockets = self.connections.get(user_id)
        if not sockets:
            return False
        sockets.discard(websocket)
        if sockets:
            return False
        self.connections.pop(user_id, None)
        return True

    def is_online(self, user_id: UUID) -> bool:
        return bool(self.connections.get(user_id))

    async def send_to_user(self, user_id: UUID, event: dict):
        stale = []
        for websocket in self.connections.get(user_id, set()).copy():
            try:
                await websocket.send_json(event)
            except RuntimeError:
                stale.append(websocket)
        for websocket in stale:
            self.disconnect(user_id, websocket)

    async def broadcast(self, user_ids: list[UUID], event: dict):
        for user_id in set(user_ids):
            await self.send_to_user(user_id, event)


manager = ConnectionManager()
