from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, HttpUrl, field_validator

from synergi.models import Priority, Status
from synergi.schemas.user import UserRead


class IssueBase(BaseModel):
    title: str
    description: str | None = None
    priority: Priority = Priority.P1


class IssueCreate(IssueBase):
    assignee_id: UUID | None = None


class IssueUpdate(BaseModel):
    """Partial update for issue metadata. Status changes are not accepted —
    use ``POST /issues/{key}/reorder`` so position and status stay coherent."""

    title: str | None = None
    description: str | None = None
    priority: Priority | None = None
    assignee_id: UUID | None = None


class IssueRead(IssueBase):
    id: UUID
    key: str
    status: Status
    position: float
    assignee_id: UUID | None
    created_by_id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class IssueReorder(BaseModel):
    """Reorder request: insert moved issue immediately above ``before_key``.
    ``None`` appends to the bottom of the column. ``target_status`` overrides
    the column when crossing lanes; defaults to the moved issue's column."""

    before_key: str | None = None
    target_status: Status | None = None


class IssueDetail(IssueRead):
    assignee: UserRead | None = None
    created_by: UserRead
    comments: list["CommentRead"] = []
    links: list["LinkRead"] = []


class CommentBase(BaseModel):
    body: str


class CommentCreate(CommentBase):
    pass


class CommentRead(CommentBase):
    id: UUID
    issue_id: UUID
    author_id: UUID
    author: UserRead
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LinkCreate(BaseModel):
    url: str
    label: str | None = None

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        HttpUrl(v)
        return v


class LinkRead(BaseModel):
    url: str
    label: str | None = None
    id: UUID
    issue_id: UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class ActivityLogRead(BaseModel):
    id: UUID
    issue_id: UUID
    actor_id: UUID
    actor: UserRead
    action: str
    old_value: str | None
    new_value: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


IssueDetail.model_rebuild()
