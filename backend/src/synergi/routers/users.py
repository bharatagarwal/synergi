"""User API endpoints — thin HTTP layer delegating to UserService."""

from uuid import UUID

from fastapi import APIRouter, HTTPException

from synergi.deps import DbSession
from synergi.domain.errors import UserNotFoundError
from synergi.models import User
from synergi.schemas import UserCreate, UserRead, UserUpdate
from synergi.services import UserService

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/", response_model=UserRead, status_code=201)
def create_user(user_in: UserCreate, db: DbSession) -> User:
    service = UserService(db)
    try:
        return service.create_user(user_in)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.get("/", response_model=list[UserRead])
def list_users(db: DbSession) -> list[User]:
    return UserService(db).list_users()


@router.get("/{user_id}", response_model=UserRead)
def get_user(user_id: UUID, db: DbSession) -> User:
    try:
        return UserService(db).get_user(user_id)
    except UserNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.patch("/{user_id}", response_model=UserRead)
def update_user(user_id: UUID, user_in: UserUpdate, db: DbSession) -> User:
    try:
        return UserService(db).update_user(user_id, user_in)
    except UserNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.delete("/{user_id}", status_code=204)
def delete_user(user_id: UUID, db: DbSession) -> None:
    try:
        UserService(db).delete_user(user_id)
    except UserNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
