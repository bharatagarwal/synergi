from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from synergi.models.base import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from synergi.models.issue import ActivityLog, Comment, Issue


class User(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "users"

    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    role: Mapped[str] = mapped_column(String(50))

    assigned_issues: Mapped[list["Issue"]] = relationship(  # noqa: F821
        back_populates="assignee", foreign_keys="Issue.assignee_id"
    )
    created_issues: Mapped[list["Issue"]] = relationship(  # noqa: F821
        back_populates="created_by", foreign_keys="Issue.created_by_id"
    )
    comments: Mapped[list["Comment"]] = relationship(back_populates="author")  # noqa: F821
    activity_logs: Mapped[list["ActivityLog"]] = relationship(  # noqa: F821
        back_populates="actor"
    )
