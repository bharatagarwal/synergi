"""User service — orchestrates I/O for user operations."""

from uuid import UUID

from sqlalchemy.orm import Session

from synergi.domain.errors import UserNotFoundError
from synergi.models import User
from synergi.schemas import UserCreate, UserUpdate


class UserService:
    """Handles user operations with database I/O."""

    def __init__(self, db: Session):
        self.db = db

    def list_users(self) -> list[User]:
        return list(self.db.query(User).all())

    def get_user(self, user_id: UUID) -> User:
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise UserNotFoundError(str(user_id))
        return user

    def get_user_by_email(self, email: str) -> User | None:
        return self.db.query(User).filter(User.email == email).first()

    def create_user(self, data: UserCreate) -> User:
        existing = self.get_user_by_email(data.email)
        if existing:
            raise ValueError(f"Email already registered: {data.email}")

        user = User(**data.model_dump())
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_user(self, user_id: UUID, data: UserUpdate) -> User:
        user = self.get_user(user_id)
        update_data = data.model_dump(exclude_unset=True)

        for field, value in update_data.items():
            setattr(user, field, value)

        self.db.commit()
        self.db.refresh(user)
        return user

    def delete_user(self, user_id: UUID) -> None:
        user = self.get_user(user_id)
        self.db.delete(user)
        self.db.commit()
