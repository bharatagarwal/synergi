"""CLI integration tests using Typer's CliRunner."""

import json
from collections.abc import Generator
from unittest.mock import patch

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from typer.testing import CliRunner

from synergi.cli.main import app
from synergi.models import Base, User

runner = CliRunner()


@pytest.fixture
def mock_db() -> Generator[Session, None, None]:
    """Create in-memory SQLite database for CLI tests."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def mock_session_local(mock_db: Session) -> Generator[type, None, None]:
    """Mock SessionLocal to return our test session."""

    class MockSessionLocal:
        def __enter__(self) -> Session:
            return mock_db

        def __exit__(self, *args: object) -> None:
            pass

    with patch("synergi.cli.users.SessionLocal", MockSessionLocal):
        with patch("synergi.cli.issues.SessionLocal", MockSessionLocal):
            yield MockSessionLocal


class TestVersionCommand:
    def test_version_shows_version(self) -> None:
        result = runner.invoke(app, ["version"])
        assert result.exit_code == 0
        assert "Synergi v0.1.0" in result.stdout


class TestUsersCLI:
    def test_list_users_empty(self, mock_session_local: type) -> None:
        result = runner.invoke(app, ["users", "list"])
        assert result.exit_code == 0
        assert json.loads(result.stdout) == []

    def test_create_user(self, mock_session_local: type) -> None:
        result = runner.invoke(
            app,
            ["users", "create", "--name", "Alice", "--email", "alice@test.com"],
        )
        assert result.exit_code == 0
        data = json.loads(result.stdout)
        assert data["name"] == "Alice"
        assert "id" in data

    def test_create_and_list_user(self, mock_session_local: type) -> None:
        runner.invoke(
            app,
            ["users", "create", "--name", "Alice", "--email", "alice@test.com"],
        )
        result = runner.invoke(app, ["users", "list"])
        assert result.exit_code == 0
        users = json.loads(result.stdout)
        assert len(users) == 1
        assert users[0]["name"] == "Alice"

    def test_get_user(self, mock_session_local: type) -> None:
        create_result = runner.invoke(
            app,
            ["users", "create", "--name", "Alice", "--email", "alice@test.com"],
        )
        user_id = json.loads(create_result.stdout)["id"]
        result = runner.invoke(app, ["users", "get", user_id])
        assert result.exit_code == 0
        data = json.loads(result.stdout)
        assert data["name"] == "Alice"
        assert data["email"] == "alice@test.com"

    def test_get_nonexistent_user(self, mock_session_local: type) -> None:
        from uuid import uuid4

        result = runner.invoke(app, ["users", "get", str(uuid4())])
        assert result.exit_code == 1
        assert "Error" in result.stdout

    def test_delete_user(self, mock_session_local: type) -> None:
        create_result = runner.invoke(
            app,
            ["users", "create", "--name", "Alice", "--email", "alice@test.com"],
        )
        user_id = json.loads(create_result.stdout)["id"]
        result = runner.invoke(app, ["users", "delete", user_id])
        assert result.exit_code == 0
        assert json.loads(result.stdout) == {"deleted": user_id}


class TestIssuesCLI:
    def _create_user(self, mock_db: Session, name: str = "Alice") -> User:
        user = User(name=name, email=f"{name.lower()}@test.com", role="dev")
        mock_db.add(user)
        mock_db.commit()
        mock_db.refresh(user)
        return user

    def test_list_issues_empty(self, mock_session_local: type) -> None:
        result = runner.invoke(app, ["issues", "list"])
        assert result.exit_code == 0
        assert json.loads(result.stdout) == []

    def test_create_issue(self, mock_db: Session, mock_session_local: type) -> None:
        user = self._create_user(mock_db)
        result = runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "Fix bug",
                "--created-by",
                str(user.id),
            ],
        )
        assert result.exit_code == 0
        data = json.loads(result.stdout)
        assert data["title"] == "Fix bug"
        assert data["key"] == "SYN-1"
        assert data["status"] == "todo"

    def test_create_and_list_issues(
        self, mock_db: Session, mock_session_local: type
    ) -> None:
        user = self._create_user(mock_db)
        runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "First",
                "--created-by",
                str(user.id),
            ],
        )
        runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "Second",
                "--created-by",
                str(user.id),
            ],
        )
        result = runner.invoke(app, ["issues", "list"])
        assert result.exit_code == 0
        issues = json.loads(result.stdout)
        assert len(issues) == 2

    def test_get_issue(self, mock_db: Session, mock_session_local: type) -> None:
        user = self._create_user(mock_db)
        create_result = runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "Fix bug",
                "--created-by",
                str(user.id),
            ],
        )
        key = json.loads(create_result.stdout)["key"]
        result = runner.invoke(app, ["issues", "get", key])
        assert result.exit_code == 0
        data = json.loads(result.stdout)
        assert data["title"] == "Fix bug"
        assert data["created_by"]["name"] == "Alice"

    def test_get_nonexistent_issue(self, mock_session_local: type) -> None:
        result = runner.invoke(app, ["issues", "get", "SYN-999"])
        assert result.exit_code == 1
        assert "Error" in result.stdout

    def test_reorder_issue_changes_status(
        self, mock_db: Session, mock_session_local: type
    ) -> None:
        user = self._create_user(mock_db)
        create_result = runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "Task",
                "--created-by",
                str(user.id),
            ],
        )
        key = json.loads(create_result.stdout)["key"]
        result = runner.invoke(
            app,
            [
                "issues",
                "reorder",
                key,
                "--actor",
                str(user.id),
                "--status",
                "done",
            ],
        )
        assert result.exit_code == 0
        data = json.loads(result.stdout)
        assert data["status"] == "done"

    def test_add_comment(self, mock_db: Session, mock_session_local: type) -> None:
        user = self._create_user(mock_db)
        create_result = runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "Task",
                "--created-by",
                str(user.id),
            ],
        )
        key = json.loads(create_result.stdout)["key"]
        result = runner.invoke(
            app,
            [
                "issues",
                "comment",
                key,
                "--author",
                str(user.id),
                "--body",
                "Working on it",
            ],
        )
        assert result.exit_code == 0
        data = json.loads(result.stdout)
        assert data["body"] == "Working on it"

    def test_add_link(self, mock_db: Session, mock_session_local: type) -> None:
        user = self._create_user(mock_db)
        create_result = runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "Task",
                "--created-by",
                str(user.id),
            ],
        )
        key = json.loads(create_result.stdout)["key"]
        result = runner.invoke(
            app,
            [
                "issues",
                "link",
                key,
                "--actor",
                str(user.id),
                "--url",
                "https://github.com/test/pr/1",
                "--label",
                "PR",
            ],
        )
        assert result.exit_code == 0
        data = json.loads(result.stdout)
        assert data["url"] == "https://github.com/test/pr/1"
        assert data["label"] == "PR"

    def test_get_activity(self, mock_db: Session, mock_session_local: type) -> None:
        user = self._create_user(mock_db)
        create_result = runner.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "Task",
                "--created-by",
                str(user.id),
            ],
        )
        key = json.loads(create_result.stdout)["key"]
        result = runner.invoke(app, ["issues", "activity", key])
        assert result.exit_code == 0
        logs = json.loads(result.stdout)
        assert len(logs) >= 1
        assert any(log["action"] == "created" for log in logs)
