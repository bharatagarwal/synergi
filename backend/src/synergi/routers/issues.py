"""Issue API endpoints — thin HTTP layer delegating to IssueService."""

from uuid import UUID

from fastapi import APIRouter, HTTPException, Query

from synergi.deps import DbSession
from synergi.domain.errors import IssueNotFoundError, UserNotFoundError
from synergi.models import ActivityLog, Comment, Issue, Link, Status
from synergi.schemas import (
    ActivityLogRead,
    CommentCreate,
    CommentRead,
    IssueCreate,
    IssueDetail,
    IssueRead,
    IssueReorder,
    IssueUpdate,
    LinkCreate,
    LinkRead,
)
from synergi.services import IssueService

router = APIRouter(prefix="/issues", tags=["issues"])


def _handle_domain_errors(e: Exception) -> None:
    if isinstance(e, IssueNotFoundError):
        raise HTTPException(status_code=404, detail=str(e)) from e
    if isinstance(e, UserNotFoundError):
        raise HTTPException(status_code=400, detail=str(e)) from e
    raise e


@router.post("/", response_model=IssueRead, status_code=201)
def create_issue(issue_in: IssueCreate, created_by_id: UUID, db: DbSession) -> Issue:
    try:
        return IssueService(db).create_issue(issue_in, created_by_id)
    except (IssueNotFoundError, UserNotFoundError) as e:
        _handle_domain_errors(e)
        raise


@router.get("/", response_model=list[IssueRead])
def list_issues(
    db: DbSession,
    status: Status | None = None,
    assignee_id: UUID | None = None,
    limit: int = Query(default=100, le=500),
    offset: int = Query(default=0, ge=0),
) -> list[Issue]:
    return IssueService(db).list_issues(status, assignee_id, limit, offset)


@router.get("/{issue_key}", response_model=IssueDetail)
def get_issue(issue_key: str, db: DbSession) -> Issue:
    try:
        return IssueService(db).get_issue(issue_key)
    except IssueNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.patch("/{issue_key}", response_model=IssueRead)
def update_issue(
    issue_key: str, issue_in: IssueUpdate, actor_id: UUID, db: DbSession
) -> Issue:
    try:
        return IssueService(db).update_issue(issue_key, issue_in, actor_id)
    except (IssueNotFoundError, UserNotFoundError) as e:
        _handle_domain_errors(e)
        raise


@router.post("/{issue_key}/reorder", response_model=IssueRead)
def reorder_issue(
    issue_key: str, body: IssueReorder, actor_id: UUID, db: DbSession
) -> Issue:
    try:
        return IssueService(db).reorder_issue(
            issue_key, body.before_key, actor_id, body.target_status
        )
    except (IssueNotFoundError, UserNotFoundError) as e:
        _handle_domain_errors(e)
        raise


@router.delete("/{issue_key}", status_code=204)
def delete_issue(issue_key: str, db: DbSession) -> None:
    try:
        IssueService(db).delete_issue(issue_key)
    except IssueNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.post("/{issue_key}/comments", response_model=CommentRead, status_code=201)
def add_comment(
    issue_key: str, comment_in: CommentCreate, author_id: UUID, db: DbSession
) -> Comment:
    try:
        return IssueService(db).add_comment(issue_key, comment_in, author_id)
    except (IssueNotFoundError, UserNotFoundError) as e:
        _handle_domain_errors(e)
        raise


@router.post("/{issue_key}/links", response_model=LinkRead, status_code=201)
def add_link(
    issue_key: str, link_in: LinkCreate, actor_id: UUID, db: DbSession
) -> Link:
    try:
        return IssueService(db).add_link(issue_key, link_in, actor_id)
    except (IssueNotFoundError, UserNotFoundError) as e:
        _handle_domain_errors(e)
        raise


@router.get("/{issue_key}/activity", response_model=list[ActivityLogRead])
def get_activity(issue_key: str, db: DbSession) -> list[ActivityLog]:
    try:
        return IssueService(db).get_activity(issue_key)
    except IssueNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
