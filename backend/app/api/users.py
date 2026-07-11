from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import EmailStr
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database.dependencies import get_db
from app.models.user import User
from app.schemas.user import AccountDeleteRequest, KeyUpload, UserKeyResponse, UserResponse
from app.services.auth_service import AuthService
from app.services.user_service import UserService

router = APIRouter(
    prefix="/users",
    tags=["Users"],
)


@router.get(
    "/",
    response_model=list[UserResponse],
)
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return AuthService.get_all_users(
        db,
        current_user.id,
    )


@router.post("/public-key")
def upload_public_key(
    data: KeyUpload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if AuthService.get_public_key(db, current_user.id):
        return {"message": "Encryption key already exists."}

    return AuthService.save_public_key(
        db,
        current_user.id,
        data,
    )


@router.get("/me/key", response_model=UserKeyResponse | None)
def get_my_key(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    key = AuthService.get_public_key(db, current_user.id)
    return key


@router.get("/by-email", response_model=UserResponse)
def get_user_by_email(
    email: EmailStr = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = AuthService.get_user_by_email(db, str(email))
    if user is None or user.id == current_user.id:
        raise HTTPException(status_code=404, detail="No user found.")
    return user


@router.delete("/me", status_code=204)
def delete_my_account(
    data: AccountDeleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        UserService.delete_account(db, current_user.id, data.password)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = AuthService.get_user(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


@router.get("/{user_id}/public-key")
def get_public_key(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    key = AuthService.get_public_key(db, user_id)
    if not key:
        raise HTTPException(status_code=404, detail="Public key not found.")
    return {"public_key": key.public_key}
