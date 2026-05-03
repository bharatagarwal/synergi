import enum
from datetime import UTC, datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from synergi.models.base import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from synergi.models.user import User


class Status(enum.StrEnum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DONE = "done"


class Priority(enum.StrEnum):
    P0 = "p0"
    P1 = "p1"
    P2 = "p2"


class Issue(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "issues"

    key: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    sequence: Mapped[int] = mapped_column(Integer, unique=True)
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[Status] = mapped_column(Enum(Status), default=Status.TODO)
    priority: Mapped[Priority] = mapped_column(Enum(Priority), default=Priority.P1)
    # Position within the issue's column. Sorted DESC: higher value =
    # visually higher in the column (more recent / dragged-up). Floats
    # so reorders compute a midpoint between neighbors without renumbering.
    position: Mapped[float] = mapped_column(
        Float, nullable=False, default=0.0, index=True
    )

    assignee_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    created_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))

    assignee: Mapped["User | None"] = relationship(  # noqa: F821
        back_populates="assigned_issues", foreign_keys=[assignee_id]
    )
    created_by: Mapped["User"] = relationship(  # noqa: F821
        back_populates="created_issues", foreign_keys=[created_by_id]
    )
    comments: Mapped[list["Comment"]] = relationship(
        back_populates="issue", cascade="all, delete-orphan"
    )
    links: Mapped[list["Link"]] = relationship(
        back_populates="issue", cascade="all, delete-orphan"
    )
    activity_logs: Mapped[list["ActivityLog"]] = relationship(
        back_populates="issue", cascade="all, delete-orphan"
    )


class Comment(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "comments"

    issue_id: Mapped[UUID] = mapped_column(ForeignKey("issues.id", ondelete="CASCADE"))
    author_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    body: Mapped[str] = mapped_column(Text)

    issue: Mapped[Issue] = relationship(back_populates="comments")
    author: Mapped["User"] = relationship(back_populates="comments")  # noqa: F821


class Link(Base, UUIDMixin):
    __tablename__ = "links"

    issue_id: Mapped[UUID] = mapped_column(ForeignKey("issues.id", ondelete="CASCADE"))
    url: Mapped[str] = mapped_column(String(2048))
    label: Mapped[str | None] = mapped_column(String(50), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(UTC)  # noqa: DTZ003
    )

    issue: Mapped[Issue] = relationship(back_populates="links")


class ActionType(enum.StrEnum):
    CREATED = "created"
    STATUS_CHANGED = "status_changed"
    PRIORITY_CHANGED = "priority_changed"
    ASSIGNED = "assigned"
    UNASSIGNED = "unassigned"
    COMMENTED = "commented"
    LINK_ADDED = "link_added"


class ActivityLog(Base, UUIDMixin):
    __tablename__ = "activity_logs"

    issue_id: Mapped[UUID] = mapped_column(ForeignKey("issues.id", ondelete="CASCADE"))
    actor_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    action: Mapped[ActionType] = mapped_column(Enum(ActionType))
    old_value: Mapped[str | None] = mapped_column(String(255), nullable=True)
    new_value: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(UTC)  # noqa: DTZ003
    )

    issue: Mapped[Issue] = relationship(back_populates="activity_logs")
    actor: Mapped["User"] = relationship(back_populates="activity_logs")  # noqa: F821
