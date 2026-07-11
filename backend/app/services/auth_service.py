from sqlalchemy import func, select, or_
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.user_key import UserKey

from app.schemas.user import UserCreate, UserLogin

from app.auth.password import (
    hash_password,
    verify_password,
)

from app.auth.jwt import (
    create_access_token,
    create_refresh_token,
)


class AuthService:

    @staticmethod
    def register(
        db: Session,
        user: UserCreate,
    ):

        email_exists = db.scalar(
            select(User).where(
                User.email == user.email
            )
        )

        if email_exists:
            raise ValueError(
                "Email already exists."
            )

        username_exists = db.scalar(
            select(User).where(
                User.username == user.username
            )
        )

        if username_exists:
            raise ValueError(
                "Username already exists."
            )

        new_user = User(
            username=user.username,
            email=user.email,
            password_hash=hash_password(
                user.password
            ),
        )

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return new_user

    @staticmethod
    def login(
        db: Session,
        user: UserLogin,
    ):

        db_user = db.scalar(
            select(User).where(
                User.email == user.email
            )
        )

        if not db_user:
            raise ValueError(
                "Invalid email or password."
            )

        if not verify_password(
            user.password,
            db_user.password_hash,
        ):
            raise ValueError(
                "Invalid email or password."
            )

        return AuthService.issue_tokens(db_user)

    @staticmethod
    def issue_tokens(user: User):
        return {
            "access_token": create_access_token(
                str(user.id)
            ),
            "refresh_token": create_refresh_token(
                str(user.id)
            ),
            "token_type": "bearer",
            "user_id": user.id,
        }

    @staticmethod
    def get_all_users(
        db: Session,
        current_user_id,
        search: str = "",
    ):

        stmt = select(User)

        if current_user_id:
            stmt = stmt.where(
                User.id != current_user_id
            )

        if search:
            stmt = stmt.where(
                or_(
                    User.username.ilike(
                        f"%{search}%"
                    ),
                    User.email.ilike(
                        f"%{search}%"
                    ),
                )
            )

        return db.scalars(stmt).all()

    @staticmethod
    def get_user(
        db: Session,
        user_id,
    ):
        return db.get(
            User,
            user_id,
        )

    @staticmethod
    def get_user_by_email(db: Session, email: str):
        return db.scalar(
            select(User).where(
                func.lower(User.email) == email.strip().lower()
            )
        )

    @staticmethod
    def get_public_key(
        db: Session,
        user_id,
    ):
        return db.scalar(
            select(UserKey).where(
                UserKey.user_id == user_id,
                UserKey.active.is_(True),
            ).order_by(UserKey.created_at.desc())
        )

    @staticmethod
    def save_public_key(
        db: Session,
        user_id,
        key_data,
    ):

        active_keys = db.scalars(
            select(UserKey).where(
                UserKey.user_id == user_id,
                UserKey.active.is_(True),
        )
    ).all()

        for key in active_keys:
            key.active = False

        next_version = (db.scalar(
            select(func.max(UserKey.key_version)).where(
                UserKey.user_id == user_id,
            )
        ) or 0) + 1

        new_key = UserKey(
            user_id=user_id,
            public_key=key_data.public_key,
            encrypted_private_key=key_data.encrypted_private_key,
            salt=key_data.salt,
            iv=key_data.iv,
            kdf_algorithm=key_data.kdf_algorithm,
            kdf_iterations=key_data.kdf_iterations,
            key_version=next_version,
            active=True,
        )

        db.add(new_key)

        db.commit()

        return {"message": "Public key saved."}
