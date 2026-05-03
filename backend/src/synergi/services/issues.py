"""Issue service — orchestrates I/O for issue operations."""

from uuid import UUID

from sqlalchemy.orm import Session, joinedload

from synergi.core.config import settings
from synergi.domain.errors import IssueNotFoundError, UserNotFoundError
from synergi.domain.issues import (
    POSITION_GAP,
    ActivityLogData,
    compute_assignment_logs,
    compute_issue_update_logs,
    compute_new_position,
    generate_issue_key,
)
from synergi.models import (
    ActionType,
    ActivityLog,
    Comment,
    Issue,
    Link,
    Status,
    User,
)
from synergi.schemas import CommentCreate, IssueCreate, IssueUpdate, LinkCreate


class IssueService:
    """Handles issue operations with database I/O."""

    def __init__(self, db: Session):
        self.db = db

    def _get_next_sequence(self) -> int:
        """Get next issue sequence number.

        NOTE: Not safe for concurrent writes. Synergi is single-user by design.
        If multi-user support is added, replace with atomic sequence table.
        """
        max_seq = self.db.query(Issue.sequence).order_by(Issue.sequence.desc()).first()
        return (max_seq[0] + 1) if max_seq else 1

    def _require_user(self, user_id: UUID) -> User:
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise UserNotFoundError(str(user_id))
        return user

    def _require_issue(self, key: str) -> Issue:
        issue = self.db.query(Issue).filter(Issue.key == key).first()
        if not issue:
            raise IssueNotFoundError(key)
        return issue

    def _persist_activity_logs(
        self, issue_id: UUID, logs: list[ActivityLogData]
    ) -> None:
        for log_data in logs:
            log = ActivityLog(
                issue_id=issue_id,
                actor_id=log_data.actor_id,
                action=log_data.action,
                old_value=log_data.old_value,
                new_value=log_data.new_value,
            )
            self.db.add(log)

    def list_issues(
        self,
        status: Status | None = None,
        assignee_id: UUID | None = None,
        limit: int = 100,
        offset: int = 0,
    ) -> list[Issue]:
        query = self.db.query(Issue)
        if status:
            query = query.filter(Issue.status == status)
        if assignee_id:
            query = query.filter(Issue.assignee_id == assignee_id)
        query = query.order_by(Issue.position.desc()).offset(offset).limit(limit)
        return list(query.all())

    def get_issue(self, key: str) -> Issue:
        issue = (
            self.db.query(Issue)
            .options(
                joinedload(Issue.assignee),
                joinedload(Issue.created_by),
                joinedload(Issue.comments).joinedload(Comment.author),
                joinedload(Issue.links),
            )
            .filter(Issue.key == key)
            .first()
        )
        if not issue:
            raise IssueNotFoundError(key)
        return issue

    def create_issue(self, data: IssueCreate, created_by_id: UUID) -> Issue:
        self._require_user(created_by_id)

        if data.assignee_id:
            self._require_user(data.assignee_id)

        seq = self._get_next_sequence()
        key = generate_issue_key(settings.issue_prefix, seq)

        # New issues land at the top of the TODO column (highest position).
        top_position = (
            self.db.query(Issue.position)
            .filter(Issue.status == Status.TODO)
            .order_by(Issue.position.desc())
            .first()
        )
        initial_position = (
            top_position[0] + POSITION_GAP if top_position else POSITION_GAP
        )

        issue = Issue(
            key=key,
            sequence=seq,
            created_by_id=created_by_id,
            position=initial_position,
            **data.model_dump(),
        )
        self.db.add(issue)
        self.db.flush()

        logs = [ActivityLogData(action=ActionType.CREATED, actor_id=created_by_id)]
        if data.assignee_id:
            logs.extend(compute_assignment_logs(created_by_id, None, data.assignee_id))
        self._persist_activity_logs(issue.id, logs)

        self.db.commit()
        self.db.refresh(issue)
        return issue

    def update_issue(self, key: str, data: IssueUpdate, actor_id: UUID) -> Issue:
        issue = self._require_issue(key)
        self._require_user(actor_id)

        update_data = data.model_dump(exclude_unset=True)
        logs: list[ActivityLogData] = []

        logs.extend(
            compute_issue_update_logs(
                actor_id=actor_id,
                old_status=issue.status,
                new_status=update_data.get("status"),
                old_priority=issue.priority,
                new_priority=update_data.get("priority"),
            )
        )

        if "assignee_id" in update_data:
            new_assignee_id = update_data.pop("assignee_id")
            if new_assignee_id:
                self._require_user(new_assignee_id)
            logs.extend(
                compute_assignment_logs(actor_id, issue.assignee_id, new_assignee_id)
            )
            issue.assignee_id = new_assignee_id

        for field, value in update_data.items():
            setattr(issue, field, value)

        self._persist_activity_logs(issue.id, logs)
        self.db.commit()
        self.db.refresh(issue)
        return issue

    def reorder_issue(
        self,
        key: str,
        before_key: str | None,
        actor_id: UUID,
        target_status: Status | None = None,
    ) -> Issue:
        """Insert ``key`` immediately above ``before_key`` in its column.

        ``before_key=None`` appends to the bottom. ``target_status`` overrides
        the destination column when crossing lanes; defaults to the moved
        issue's current column. Persists a STATUS_CHANGED activity log on
        cross-column drops.
        """
        issue = self._require_issue(key)
        self._require_user(actor_id)

        destination = target_status or issue.status
        if before_key is not None:
            before_issue = self._require_issue(before_key)
            destination = before_issue.status

        column_issues = (
            self.db.query(Issue)
            .filter(Issue.status == destination, Issue.id != issue.id)
            .order_by(Issue.position.desc())
            .all()
        )

        above_position, below_position = self._find_neighbors(column_issues, before_key)
        new_position = compute_new_position(above_position, below_position)

        logs: list[ActivityLogData] = []
        if issue.status != destination:
            logs.extend(
                compute_issue_update_logs(
                    actor_id=actor_id,
                    old_status=issue.status,
                    new_status=destination,
                    old_priority=issue.priority,
                    new_priority=None,
                )
            )

        issue.status = destination
        issue.position = new_position

        self._persist_activity_logs(issue.id, logs)
        self.db.commit()
        self.db.refresh(issue)
        return issue

    @staticmethod
    def _find_neighbors(
        column_issues: list[Issue], before_key: str | None
    ) -> tuple[float | None, float | None]:
        """Return (above_position, below_position) for the insertion slot.

        ``column_issues`` must already exclude the issue being moved and be
        sorted by position DESC (top of column first).
        """
        if before_key is None:
            # Append: above is the last (lowest-positioned) card; nothing below.
            above = column_issues[-1].position if column_issues else None
            return above, None

        idx = next(
            (i for i, it in enumerate(column_issues) if it.key == before_key),
            None,
        )
        if idx is None:
            # before_key not in column (e.g., it was the moved issue, now removed).
            # Treat as append.
            above = column_issues[-1].position if column_issues else None
            return above, None

        above = column_issues[idx - 1].position if idx > 0 else None
        below = column_issues[idx].position
        return above, below

    def delete_issue(self, key: str) -> None:
        issue = self._require_issue(key)
        self.db.delete(issue)
        self.db.commit()

    def add_comment(self, key: str, data: CommentCreate, author_id: UUID) -> Comment:
        issue = self._require_issue(key)
        author = self._require_user(author_id)

        comment = Comment(issue_id=issue.id, author_id=author_id, **data.model_dump())
        self.db.add(comment)
        self.db.flush()

        self._persist_activity_logs(
            issue.id,
            [ActivityLogData(action=ActionType.COMMENTED, actor_id=author_id)],
        )

        self.db.commit()
        self.db.refresh(comment)
        comment.author = author
        return comment

    def add_link(self, key: str, data: LinkCreate, actor_id: UUID) -> Link:
        issue = self._require_issue(key)
        self._require_user(actor_id)

        link = Link(issue_id=issue.id, url=str(data.url), label=data.label)
        self.db.add(link)
        self.db.flush()

        self._persist_activity_logs(
            issue.id,
            [
                ActivityLogData(
                    action=ActionType.LINK_ADDED,
                    actor_id=actor_id,
                    new_value=str(data.url),
                )
            ],
        )

        self.db.commit()
        self.db.refresh(link)
        return link

    def get_activity(self, key: str) -> list[ActivityLog]:
        issue = self._require_issue(key)
        return list(
            self.db.query(ActivityLog)
            .options(joinedload(ActivityLog.actor))
            .filter(ActivityLog.issue_id == issue.id)
            .order_by(ActivityLog.created_at.desc())
            .all()
        )
