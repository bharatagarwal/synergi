"""Integration tests for services."""

from uuid import uuid4

import pytest
from sqlalchemy.orm import Session

from synergi.domain.errors import IssueNotFoundError, UserNotFoundError
from synergi.models import Priority, Status, User
from synergi.schemas import (
    CommentCreate,
    IssueCreate,
    IssueUpdate,
    LinkCreate,
    UserCreate,
)
from synergi.services import IssueService, UserService


class TestUserService:
    def test_create_user(self, db: Session) -> None:
        service = UserService(db)
        user = service.create_user(
            UserCreate(name="Alice", email="alice@test.com", role="dev")
        )
        assert user.name == "Alice"
        assert user.email == "alice@test.com"
        assert user.id is not None

    def test_create_duplicate_email_raises(self, db: Session) -> None:
        service = UserService(db)
        service.create_user(
            UserCreate(name="Alice", email="alice@test.com", role="dev")
        )
        with pytest.raises(ValueError, match="already registered"):
            service.create_user(
                UserCreate(name="Bob", email="alice@test.com", role="dev")
            )

    def test_get_user(self, db: Session) -> None:
        service = UserService(db)
        created = service.create_user(
            UserCreate(name="Alice", email="alice@test.com", role="dev")
        )
        fetched = service.get_user(created.id)
        assert fetched.id == created.id
        assert fetched.name == "Alice"

    def test_get_nonexistent_user_raises(self, db: Session) -> None:
        service = UserService(db)
        with pytest.raises(UserNotFoundError):
            service.get_user(uuid4())

    def test_list_users(self, db: Session) -> None:
        service = UserService(db)
        service.create_user(
            UserCreate(name="Alice", email="alice@test.com", role="dev")
        )
        service.create_user(UserCreate(name="Bob", email="bob@test.com", role="pm"))
        users = service.list_users()
        assert len(users) == 2

    def test_delete_user(self, db: Session) -> None:
        service = UserService(db)
        user = service.create_user(
            UserCreate(name="Alice", email="alice@test.com", role="dev")
        )
        service.delete_user(user.id)
        with pytest.raises(UserNotFoundError):
            service.get_user(user.id)


class TestIssueService:
    def _create_user(self, db: Session, name: str = "Alice") -> User:
        user = User(name=name, email=f"{name.lower()}@test.com", role="dev")
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def test_create_issue(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(
            IssueCreate(title="Fix bug", priority=Priority.P0),
            created_by_id=user.id,
        )
        assert issue.title == "Fix bug"
        assert issue.key == "SYN-1"
        assert issue.status == Status.TODO
        assert issue.priority == Priority.P0
        assert issue.created_by_id == user.id

    def test_create_issue_increments_sequence(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue1 = service.create_issue(IssueCreate(title="First"), created_by_id=user.id)
        issue2 = service.create_issue(
            IssueCreate(title="Second"), created_by_id=user.id
        )
        assert issue1.key == "SYN-1"
        assert issue2.key == "SYN-2"

    def test_create_issue_with_assignee(self, db: Session) -> None:
        creator = self._create_user(db, "Creator")
        assignee = self._create_user(db, "Assignee")
        service = IssueService(db)
        issue = service.create_issue(
            IssueCreate(title="Task", assignee_id=assignee.id),
            created_by_id=creator.id,
        )
        assert issue.assignee_id == assignee.id

    def test_create_issue_invalid_creator_raises(self, db: Session) -> None:
        service = IssueService(db)
        with pytest.raises(UserNotFoundError):
            service.create_issue(IssueCreate(title="Task"), created_by_id=uuid4())

    def test_create_issue_invalid_assignee_raises(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        with pytest.raises(UserNotFoundError):
            service.create_issue(
                IssueCreate(title="Task", assignee_id=uuid4()),
                created_by_id=user.id,
            )

    def test_get_issue(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        created = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)
        fetched = service.get_issue(created.key)
        assert fetched.id == created.id
        assert fetched.title == "Task"

    def test_get_nonexistent_issue_raises(self, db: Session) -> None:
        service = IssueService(db)
        with pytest.raises(IssueNotFoundError):
            service.get_issue("SYN-999")

    def test_list_issues(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        service.create_issue(IssueCreate(title="First"), created_by_id=user.id)
        service.create_issue(IssueCreate(title="Second"), created_by_id=user.id)
        issues = service.list_issues()
        assert len(issues) == 2

    def test_list_issues_filter_by_status(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue1 = service.create_issue(IssueCreate(title="First"), created_by_id=user.id)
        service.create_issue(IssueCreate(title="Second"), created_by_id=user.id)
        service.reorder_issue(
            issue1.key, before_key=None, actor_id=user.id, target_status=Status.DONE
        )

        todo_issues = service.list_issues(status=Status.TODO)
        done_issues = service.list_issues(status=Status.DONE)
        assert len(todo_issues) == 1
        assert len(done_issues) == 1

    def test_list_issues_filter_by_assignee(self, db: Session) -> None:
        user1 = self._create_user(db, "Alice")
        user2 = self._create_user(db, "Bob")
        service = IssueService(db)
        service.create_issue(
            IssueCreate(title="Alice's task", assignee_id=user1.id),
            created_by_id=user1.id,
        )
        service.create_issue(
            IssueCreate(title="Bob's task", assignee_id=user2.id),
            created_by_id=user1.id,
        )

        alice_issues = service.list_issues(assignee_id=user1.id)
        assert len(alice_issues) == 1
        assert alice_issues[0].title == "Alice's task"

    def test_update_issue_priority(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)

        updated = service.update_issue(
            issue.key, IssueUpdate(priority=Priority.P0), user.id
        )
        assert updated.priority == Priority.P0

    def test_update_issue_creates_priority_activity_log(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)
        service.update_issue(issue.key, IssueUpdate(priority=Priority.P0), user.id)

        activity = service.get_activity(issue.key)
        actions = [log.action.value for log in activity]
        assert "priority_changed" in actions

    def test_update_issue_assignee(self, db: Session) -> None:
        creator = self._create_user(db, "Creator")
        assignee = self._create_user(db, "Assignee")
        service = IssueService(db)
        issue = service.create_issue(
            IssueCreate(title="Task"), created_by_id=creator.id
        )

        updated = service.update_issue(
            issue.key, IssueUpdate(assignee_id=assignee.id), creator.id
        )
        assert updated.assignee_id == assignee.id

    def test_delete_issue(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)

        service.delete_issue(issue.key)
        with pytest.raises(IssueNotFoundError):
            service.get_issue(issue.key)

    def test_add_comment(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)

        comment = service.add_comment(
            issue.key, CommentCreate(body="This is a comment"), user.id
        )
        assert comment.body == "This is a comment"
        assert comment.author_id == user.id

    def test_add_link(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)

        link = service.add_link(
            issue.key,
            LinkCreate(url="https://github.com/test/repo", label="PR"),
            user.id,
        )
        assert link.url == "https://github.com/test/repo"
        assert link.label == "PR"

    def test_get_activity_includes_creation(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)

        activity = service.get_activity(issue.key)
        assert len(activity) >= 1
        assert any(log.action.value == "created" for log in activity)

    def test_create_issue_assigns_position_above_existing(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        first = service.create_issue(IssueCreate(title="A"), created_by_id=user.id)
        second = service.create_issue(IssueCreate(title="B"), created_by_id=user.id)
        # Newer issue lands above the older one (greater position).
        assert second.position > first.position

    def test_list_issues_orders_by_position_desc(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        a = service.create_issue(IssueCreate(title="A"), created_by_id=user.id)
        b = service.create_issue(IssueCreate(title="B"), created_by_id=user.id)
        c = service.create_issue(IssueCreate(title="C"), created_by_id=user.id)
        listed = service.list_issues()
        # Newest first (highest position).
        assert [i.key for i in listed] == [c.key, b.key, a.key]

    def test_reorder_within_column_inserts_before(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        a = service.create_issue(IssueCreate(title="A"), created_by_id=user.id)
        service.create_issue(IssueCreate(title="B"), created_by_id=user.id)
        c = service.create_issue(IssueCreate(title="C"), created_by_id=user.id)
        # Initial top-down: C, B, A. Move A above C.
        moved = service.reorder_issue(a.key, before_key=c.key, actor_id=user.id)
        assert moved.position > c.position
        listed = service.list_issues(status=Status.TODO)
        assert [i.key for i in listed][0] == a.key

    def test_reorder_to_bottom_when_before_key_none(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        a = service.create_issue(IssueCreate(title="A"), created_by_id=user.id)
        service.create_issue(IssueCreate(title="B"), created_by_id=user.id)
        c = service.create_issue(IssueCreate(title="C"), created_by_id=user.id)
        # Move C to the bottom.
        moved = service.reorder_issue(c.key, before_key=None, actor_id=user.id)
        assert moved.position < a.position

    def test_reorder_across_columns_changes_status_and_logs(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        issue = service.create_issue(IssueCreate(title="Task"), created_by_id=user.id)
        moved = service.reorder_issue(
            issue.key,
            before_key=None,
            actor_id=user.id,
            target_status=Status.IN_PROGRESS,
        )
        assert moved.status == Status.IN_PROGRESS
        activity = service.get_activity(moved.key)
        assert any(log.action.value == "status_changed" for log in activity)

    def test_reorder_nonexistent_issue_raises(self, db: Session) -> None:
        user = self._create_user(db)
        service = IssueService(db)
        with pytest.raises(IssueNotFoundError):
            service.reorder_issue("SYN-999", before_key=None, actor_id=user.id)
