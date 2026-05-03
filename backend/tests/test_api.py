"""API integration tests for routers."""

import tempfile
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from synergi.deps import get_db
from synergi.main import app
from synergi.models import Base


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    """Create a test client with temp file database."""
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test.db"
        engine = create_engine(f"sqlite:///{db_path}")
        Base.metadata.create_all(engine)
        TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

        def override_get_db() -> Generator[Session, None, None]:
            db = TestSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        with TestClient(app) as test_client:
            yield test_client
        app.dependency_overrides.clear()


class TestHealthEndpoint:
    def test_health_returns_ok(self, client: TestClient) -> None:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


class TestUserEndpoints:
    def test_create_user(self, client: TestClient) -> None:
        response = client.post(
            "/users/",
            json={"name": "Alice", "email": "alice@test.com", "role": "dev"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Alice"
        assert data["email"] == "alice@test.com"
        assert "id" in data

    def test_create_duplicate_email_fails(self, client: TestClient) -> None:
        client.post(
            "/users/",
            json={"name": "Alice", "email": "alice@test.com", "role": "dev"},
        )
        response = client.post(
            "/users/",
            json={"name": "Bob", "email": "alice@test.com", "role": "pm"},
        )
        assert response.status_code == 400

    def test_list_users(self, client: TestClient) -> None:
        client.post(
            "/users/", json={"name": "Alice", "email": "alice@test.com", "role": "dev"}
        )
        client.post(
            "/users/", json={"name": "Bob", "email": "bob@test.com", "role": "pm"}
        )
        response = client.get("/users/")
        assert response.status_code == 200
        assert len(response.json()) == 2

    def test_get_user(self, client: TestClient) -> None:
        create_resp = client.post(
            "/users/",
            json={"name": "Alice", "email": "alice@test.com", "role": "dev"},
        )
        user_id = create_resp.json()["id"]
        response = client.get(f"/users/{user_id}")
        assert response.status_code == 200
        assert response.json()["name"] == "Alice"

    def test_get_nonexistent_user(self, client: TestClient) -> None:
        from uuid import uuid4

        response = client.get(f"/users/{uuid4()}")
        assert response.status_code == 404

    def test_update_user(self, client: TestClient) -> None:
        create_resp = client.post(
            "/users/",
            json={"name": "Alice", "email": "alice@test.com", "role": "dev"},
        )
        user_id = create_resp.json()["id"]
        response = client.patch(f"/users/{user_id}", json={"name": "Alicia"})
        assert response.status_code == 200
        assert response.json()["name"] == "Alicia"

    def test_delete_user(self, client: TestClient) -> None:
        create_resp = client.post(
            "/users/",
            json={"name": "Alice", "email": "alice@test.com", "role": "dev"},
        )
        user_id = create_resp.json()["id"]
        response = client.delete(f"/users/{user_id}")
        assert response.status_code == 204
        # Verify deleted
        get_resp = client.get(f"/users/{user_id}")
        assert get_resp.status_code == 404


class TestIssueEndpoints:
    def _create_user(self, client: TestClient, name: str = "Alice") -> str:
        resp = client.post(
            "/users/",
            json={"name": name, "email": f"{name.lower()}@test.com", "role": "dev"},
        )
        return resp.json()["id"]

    def test_create_issue(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        response = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug", "priority": "p0"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "Fix bug"
        assert data["key"] == "SYN-1"
        assert data["priority"] == "p0"
        assert data["status"] == "todo"

    def test_create_issue_invalid_creator(self, client: TestClient) -> None:
        from uuid import uuid4

        response = client.post(
            "/issues/",
            params={"created_by_id": str(uuid4())},
            json={"title": "Fix bug"},
        )
        assert response.status_code == 400

    def test_list_issues(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        client.post(
            "/issues/", params={"created_by_id": user_id}, json={"title": "First"}
        )
        client.post(
            "/issues/", params={"created_by_id": user_id}, json={"title": "Second"}
        )
        response = client.get("/issues/")
        assert response.status_code == 200
        assert len(response.json()) == 2

    def test_list_issues_filter_status(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        client.post(
            "/issues/", params={"created_by_id": user_id}, json={"title": "First"}
        )
        response = client.get("/issues/", params={"status": "todo"})
        assert response.status_code == 200
        assert len(response.json()) == 1

    def test_get_issue(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        create_resp = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug"},
        )
        key = create_resp.json()["key"]
        response = client.get(f"/issues/{key}")
        assert response.status_code == 200
        assert response.json()["title"] == "Fix bug"

    def test_get_nonexistent_issue(self, client: TestClient) -> None:
        response = client.get("/issues/SYN-999")
        assert response.status_code == 404

    def test_update_issue(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        create_resp = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug"},
        )
        key = create_resp.json()["key"]
        response = client.patch(
            f"/issues/{key}",
            params={"actor_id": user_id},
            json={"priority": "p0"},
        )
        assert response.status_code == 200
        assert response.json()["priority"] == "p0"

    def test_reorder_issue_changes_status(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        create_resp = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug"},
        )
        key = create_resp.json()["key"]
        response = client.post(
            f"/issues/{key}/reorder",
            params={"actor_id": user_id},
            json={"before_key": None, "target_status": "done"},
        )
        assert response.status_code == 200
        assert response.json()["status"] == "done"

    def test_delete_issue(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        create_resp = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug"},
        )
        key = create_resp.json()["key"]
        response = client.delete(f"/issues/{key}")
        assert response.status_code == 204
        # Verify deleted
        get_resp = client.get(f"/issues/{key}")
        assert get_resp.status_code == 404

    def test_add_comment(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        create_resp = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug"},
        )
        key = create_resp.json()["key"]
        response = client.post(
            f"/issues/{key}/comments",
            params={"author_id": user_id},
            json={"body": "Working on it"},
        )
        assert response.status_code == 201
        assert response.json()["body"] == "Working on it"

    def test_add_link(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        create_resp = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug"},
        )
        key = create_resp.json()["key"]
        response = client.post(
            f"/issues/{key}/links",
            params={"actor_id": user_id},
            json={"url": "https://github.com/test/pr/1", "label": "PR"},
        )
        assert response.status_code == 201
        assert response.json()["label"] == "PR"

    def test_get_activity(self, client: TestClient) -> None:
        user_id = self._create_user(client)
        create_resp = client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Fix bug"},
        )
        key = create_resp.json()["key"]
        response = client.get(f"/issues/{key}/activity")
        assert response.status_code == 200
        assert len(response.json()) >= 1
        assert any(log["action"] == "created" for log in response.json())
