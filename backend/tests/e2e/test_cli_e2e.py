"""E2E tests for CLI - real database, no mocks."""

import json
import os
import tempfile
import uuid
from collections.abc import Generator
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from typer.testing import CliRunner

from synergi.cli.main import app
from synergi.models import Base

runner = CliRunner()


@pytest.fixture(scope="module")
def cli_db_path() -> Generator[Path, None, None]:
    """Create a real SQLite database file for CLI E2E tests."""
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "cli_e2e_test.db"
        engine = create_engine(f"sqlite:///{db_path}")
        Base.metadata.create_all(engine)
        yield db_path


@pytest.fixture(scope="module")
def cli_env(cli_db_path: Path) -> Generator[dict[str, str], None, None]:
    """Environment with DATABASE_URL pointing to test database."""
    env = os.environ.copy()
    env["DATABASE_URL"] = f"sqlite:///{cli_db_path}"
    yield env


@pytest.fixture
def run_cli() -> Generator[CliRunner, None, None]:
    """CLI runner."""
    yield runner


@pytest.mark.e2e
class TestCLIVersionE2E:
    def test_version_command(self, run_cli: CliRunner) -> None:
        result = run_cli.invoke(app, ["version"])
        assert result.exit_code == 0
        assert "Synergi v0.1.0" in result.stdout


@pytest.mark.e2e
class TestCLIUserFlowE2E:
    """Test complete user lifecycle via CLI with real database."""

    def test_create_list_get_delete_user(
        self, run_cli: CliRunner, cli_env: dict[str, str]
    ) -> None:
        unique_id = uuid.uuid4().hex[:8]
        email = f"cli_e2e_user_{unique_id}@test.com"

        # Create user
        create_result = run_cli.invoke(
            app,
            ["users", "create", "--name", "CLI E2E User", "--email", email],
            env=cli_env,
        )
        assert create_result.exit_code == 0
        user = json.loads(create_result.stdout)
        assert user["name"] == "CLI E2E User"
        user_id = user["id"]

        # List users
        list_result = run_cli.invoke(app, ["users", "list"], env=cli_env)
        assert list_result.exit_code == 0
        users = json.loads(list_result.stdout)
        assert any(u["id"] == user_id for u in users)

        # Get user
        get_result = run_cli.invoke(app, ["users", "get", user_id], env=cli_env)
        assert get_result.exit_code == 0
        fetched_user = json.loads(get_result.stdout)
        assert fetched_user["email"] == email

        # Delete user
        delete_result = run_cli.invoke(app, ["users", "delete", user_id], env=cli_env)
        assert delete_result.exit_code == 0
        assert json.loads(delete_result.stdout) == {"deleted": user_id}

        # Verify deleted
        get_deleted = run_cli.invoke(app, ["users", "get", user_id], env=cli_env)
        assert get_deleted.exit_code == 1


@pytest.mark.e2e
class TestCLIIssueFlowE2E:
    """Test complete issue lifecycle via CLI with real database."""

    @pytest.fixture
    def cli_user(self, run_cli: CliRunner, cli_env: dict[str, str]) -> dict[str, str]:
        """Create a user for CLI issue tests."""
        unique_id = uuid.uuid4().hex[:8]
        result = run_cli.invoke(
            app,
            [
                "users",
                "create",
                "--name",
                "CLI Issue User",
                "--email",
                f"cli_issue_user_{unique_id}@test.com",
            ],
            env=cli_env,
        )
        return json.loads(result.stdout)

    def test_create_update_comment_issue(
        self,
        run_cli: CliRunner,
        cli_env: dict[str, str],
        cli_user: dict[str, str],
    ) -> None:
        user_id = cli_user["id"]

        # Create issue
        create_result = run_cli.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "CLI E2E Test Issue",
                "--created-by",
                user_id,
                "--priority",
                "p1",
            ],
            env=cli_env,
        )
        assert create_result.exit_code == 0
        issue = json.loads(create_result.stdout)
        assert issue["title"] == "CLI E2E Test Issue"
        assert issue["status"] == "todo"
        assert issue["priority"] == "p1"
        issue_key = issue["key"]

        # List issues
        list_result = run_cli.invoke(app, ["issues", "list"], env=cli_env)
        assert list_result.exit_code == 0
        issues = json.loads(list_result.stdout)
        assert any(i["key"] == issue_key for i in issues)

        # Move to a new column via reorder
        reorder_result = run_cli.invoke(
            app,
            [
                "issues",
                "reorder",
                issue_key,
                "--actor",
                user_id,
                "--status",
                "in_progress",
            ],
            env=cli_env,
        )
        assert reorder_result.exit_code == 0
        moved = json.loads(reorder_result.stdout)
        assert moved["status"] == "in_progress"

        # Add comment
        comment_result = run_cli.invoke(
            app,
            [
                "issues",
                "comment",
                issue_key,
                "--author",
                user_id,
                "--body",
                "CLI E2E comment",
            ],
            env=cli_env,
        )
        assert comment_result.exit_code == 0
        comment = json.loads(comment_result.stdout)
        assert comment["body"] == "CLI E2E comment"

        # Get issue with comments
        get_result = run_cli.invoke(app, ["issues", "get", issue_key], env=cli_env)
        assert get_result.exit_code == 0
        detail = json.loads(get_result.stdout)
        assert detail["status"] == "in_progress"
        assert len(detail["comments"]) == 1

        # Check activity
        activity_result = run_cli.invoke(
            app, ["issues", "activity", issue_key], env=cli_env
        )
        assert activity_result.exit_code == 0
        activity = json.loads(activity_result.stdout)
        actions = [log["action"] for log in activity]
        assert "created" in actions
        assert "status_changed" in actions

    def test_issue_links(
        self,
        run_cli: CliRunner,
        cli_env: dict[str, str],
        cli_user: dict[str, str],
    ) -> None:
        user_id = cli_user["id"]

        # Create issue
        create_result = run_cli.invoke(
            app,
            [
                "issues",
                "create",
                "--title",
                "CLI Link Test",
                "--created-by",
                user_id,
            ],
            env=cli_env,
        )
        issue_key = json.loads(create_result.stdout)["key"]

        # Add link
        link_result = run_cli.invoke(
            app,
            [
                "issues",
                "link",
                issue_key,
                "--actor",
                user_id,
                "--url",
                "https://github.com/test/cli/pr/456",
                "--label",
                "PR",
            ],
            env=cli_env,
        )
        assert link_result.exit_code == 0
        link = json.loads(link_result.stdout)
        assert link["url"] == "https://github.com/test/cli/pr/456"

        # Verify link in issue detail
        get_result = run_cli.invoke(app, ["issues", "get", issue_key], env=cli_env)
        detail = json.loads(get_result.stdout)
        assert len(detail["links"]) == 1


@pytest.mark.e2e
class TestCLIErrorHandlingE2E:
    """Test error handling via CLI with real database."""

    def test_nonexistent_user(
        self, run_cli: CliRunner, cli_env: dict[str, str]
    ) -> None:
        result = run_cli.invoke(app, ["users", "get", str(uuid.uuid4())], env=cli_env)
        assert result.exit_code == 1
        assert "Error" in result.stdout

    def test_nonexistent_issue(
        self, run_cli: CliRunner, cli_env: dict[str, str]
    ) -> None:
        result = run_cli.invoke(app, ["issues", "get", "SYN-99999"], env=cli_env)
        assert result.exit_code == 1
        assert "Error" in result.stdout

    def test_duplicate_email(self, run_cli: CliRunner, cli_env: dict[str, str]) -> None:
        unique_id = uuid.uuid4().hex[:8]
        email = f"cli_dup_{unique_id}@test.com"

        run_cli.invoke(
            app,
            ["users", "create", "--name", "First", "--email", email],
            env=cli_env,
        )
        result = run_cli.invoke(
            app,
            ["users", "create", "--name", "Second", "--email", email],
            env=cli_env,
        )
        assert result.exit_code == 1
        assert "Error" in result.stdout
