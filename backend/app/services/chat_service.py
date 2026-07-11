from uuid import UUID

from datetime import datetime, UTC

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.models.conversation import Conversation
from app.models.message import Message
from app.models.user import User
from app.models.user_key import UserKey


class ChatService:

    @staticmethod
    def create_or_get_conversation(
        db: Session,
        user1_id: UUID,
        user2_id: UUID,
    ):
        other_user = db.get(User, user2_id)
        if other_user is None:
            raise ValueError("User not found.")

        conversation = (
            db.query(Conversation)
            .filter(
                or_(
                    and_(
                        Conversation.user1_id == user1_id,
                        Conversation.user2_id == user2_id,
                    ),
                    and_(
                        Conversation.user1_id == user2_id,
                        Conversation.user2_id == user1_id,
                    ),
                )
            )
            .first()
        )

        if conversation:
            return {
                "id": conversation.id,
                "other_user": other_user,
                "created_at": conversation.created_at,
            }

        conversation = Conversation(
            user1_id=user1_id,
            user2_id=user2_id,
        )

        db.add(conversation)
        db.commit()
        db.refresh(conversation)

        return {
            "id": conversation.id,
            "other_user": other_user,
            "created_at": conversation.created_at,
        }

    @staticmethod
    def get_user_conversations(
        db: Session,
        user_id: UUID,
    ):
        conversations = (
            db.query(Conversation)
            .filter(
                or_(
                    Conversation.user1_id == user_id,
                    Conversation.user2_id == user_id,
                )
            )
            .order_by(
                Conversation.created_at.desc()
            )
            .all()
        )

        result = []

        for conversation in conversations:

            other_user_id = (
                conversation.user2_id
                if conversation.user1_id == user_id
                else conversation.user1_id
            )

            other_user = db.get(
                User,
                other_user_id,
            )

            result.append(
                {
                    "id": conversation.id,
                    "other_user": other_user,
                    "created_at": conversation.created_at,
                }
            )

        return result

    @staticmethod
    def send_message(
        db: Session,
        conversation_id: UUID,
        sender_id: UUID,
        receiver_id: UUID,
        encrypted_message: str,
        sender_encrypted_key: str,
        receiver_encrypted_key: str,
        iv: str,
    ):

        conversation = ChatService.get_conversation(
            db,
            conversation_id,
        )

        if conversation is None:
            raise ValueError(
                "Conversation not found."
            )

        if sender_id not in (
            conversation.user1_id,
            conversation.user2_id,
        ):
            raise PermissionError(
                "Access denied."
            )

        if receiver_id not in (
            conversation.user1_id,
            conversation.user2_id,
        ):
            raise PermissionError(
                "Invalid receiver."
            )

        if receiver_id == sender_id:
            raise PermissionError(
                "Receiver must be the other conversation participant."
            )

        receiver_key = db.scalar(
            select(UserKey).where(
                UserKey.user_id == receiver_id,
                UserKey.active.is_(True),
            )
        )
        if receiver_key is None:
            raise ValueError(
                "Receiver has not configured secure messaging."
            )

        message = Message(
            conversation_id=conversation_id,
            sender_id=sender_id,
            receiver_id=receiver_id,
            encrypted_message=encrypted_message,
            sender_encrypted_key=sender_encrypted_key,
            receiver_encrypted_key=receiver_encrypted_key,
            iv=iv,
        )

        db.add(message)
        db.commit()
        db.refresh(message)

        return message

    @staticmethod
    def get_messages(
        db: Session,
        conversation_id: UUID,
        user_id: UUID,
    ):

        conversation = ChatService.get_conversation(
            db,
            conversation_id,
        )

        if conversation is None:
            raise ValueError(
                "Conversation not found."
            )

        if user_id not in (
            conversation.user1_id,
            conversation.user2_id,
        ):
            raise PermissionError(
                "Access denied."
            )

        return (
            db.query(Message)
            .filter(
                Message.conversation_id == conversation_id
            )
            .order_by(
                Message.created_at.asc()
            )
            .all()
        )

    @staticmethod
    def get_conversation(
        db: Session,
        conversation_id: UUID,
    ):
        return db.get(
            Conversation,
            conversation_id,
        )

    @staticmethod
    def delete_message(db: Session, conversation_id: UUID, message_id: UUID, user_id: UUID):
        conversation = ChatService.get_conversation(db, conversation_id)
        if conversation is None:
            raise ValueError("Conversation not found.")
        message = db.get(Message, message_id)
        if message is None or message.conversation_id != conversation_id:
            raise ValueError("Message not found.")
        if message.sender_id != user_id:
            raise PermissionError("Only the sender can delete this message.")
        participant_ids = [conversation.user1_id, conversation.user2_id]
        db.delete(message)
        db.commit()
        return participant_ids

    @staticmethod
    def mark_messages_read(db: Session, conversation_id: UUID, user_id: UUID):
        conversation = ChatService.get_conversation(db, conversation_id)
        if conversation is None:
            raise ValueError("Conversation not found.")
        if user_id not in (conversation.user1_id, conversation.user2_id):
            raise PermissionError("Access denied.")

        messages = db.query(Message).filter(
            Message.conversation_id == conversation_id,
            Message.receiver_id == user_id,
            Message.read_at.is_(None),
        ).all()
        if not messages:
            return []
        read_at = datetime.now(UTC)
        for message in messages:
            message.read_at = read_at
        db.commit()
        return [message.id for message in messages]
