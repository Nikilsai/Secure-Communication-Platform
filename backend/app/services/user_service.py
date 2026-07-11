from pathlib import Path
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.auth.password import verify_password
from app.models.file import SecureFile
from app.models.user import User


class UserService:
    @staticmethod
    def delete_account(db: Session, user_id: UUID, password: str) -> None:
        user = db.get(User, user_id)
        if user is None:
            raise ValueError("User not found.")
        if not verify_password(password, user.password_hash):
            raise PermissionError("Password is incorrect.")

        encrypted_paths = db.scalars(
            select(SecureFile.encrypted_file_path).where(
                or_(SecureFile.sender_id == user_id, SecureFile.receiver_id == user_id)
            )
        ).all()
        db.delete(user)
        db.commit()
        for encrypted_path in encrypted_paths:
            try:
                Path(encrypted_path).unlink(missing_ok=True)
            except OSError:
                # The database deletion succeeded; an unavailable storage file
                # cannot be accessed by any remaining account.
                pass
