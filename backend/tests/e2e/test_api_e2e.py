"""E2E tests for API - real server, real database, real HTTP."""

import uuid

import httpx
import pytest


@pytest.mark.e2e
class TestHealthE2E:
    def test_health_endpoint(self, e2e_client: httpx.Client) -> None:
        response = e2e_client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


@pytest.mark.e2e
class TestUserFlowE2E:
    """Test complete user lifecycle via real HTTP."""

    def test_create_list_get_delete_user(self, e2e_client: httpx.Client) -> None:
        # Create user
        unique_id = uuid.uuid4().hex[:8]
        create_resp = e2e_client.post(
            "/users/",
            json={
                "name": "E2E Alice",
                "email": f"e2e_alice_{unique_id}@test.com",
                "role": "dev",
            },
        )
        assert create_resp.status_code == 201
        user = create_resp.json()
        assert user["name"] == "E2E Alice"
        user_id = user["id"]

        # List users - should include our user
        list_resp = e2e_client.get("/users/")
        assert list_resp.status_code == 200
        users = list_resp.json()
        assert any(u["id"] == user_id for u in users)

        # Get user
        get_resp = e2e_client.get(f"/users/{user_id}")
        assert get_resp.status_code == 200
        assert get_resp.json()["email"] == f"e2e_alice_{unique_id}@test.com"

        # Delete user
        delete_resp = e2e_client.delete(f"/users/{user_id}")
        assert delete_resp.status_code == 204

        # Verify deleted
        get_deleted_resp = e2e_client.get(f"/users/{user_id}")
        assert get_deleted_resp.status_code == 404


@pytest.mark.e2e
class TestIssueFlowE2E:
    """Test complete issue lifecycle via real HTTP."""

    @pytest.fixture
    def e2e_user(self, e2e_client: httpx.Client) -> dict[str, str]:
        """Create a user for issue tests with unique email."""
        unique_id = uuid.uuid4().hex[:8]
        resp = e2e_client.post(
            "/users/",
            json={
                "name": "E2E Issue User",
                "email": f"e2e_issue_user_{unique_id}@test.com",
                "role": "dev",
            },
        )
        return resp.json()

    def test_create_update_comment_issue(
        self, e2e_client: httpx.Client, e2e_user: dict[str, str]
    ) -> None:
        user_id = e2e_user["id"]

        # Create issue
        create_resp = e2e_client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "E2E Test Issue", "priority": "p0"},
        )
        assert create_resp.status_code == 201
        issue = create_resp.json()
        assert issue["title"] == "E2E Test Issue"
        assert issue["status"] == "todo"
        assert issue["priority"] == "p0"
        issue_key = issue["key"]

        # List issues
        list_resp = e2e_client.get("/issues/")
        assert list_resp.status_code == 200
        issues = list_resp.json()
        assert any(i["key"] == issue_key for i in issues)

        # Move issue to a new column via reorder
        reorder_resp = e2e_client.post(
            f"/issues/{issue_key}/reorder",
            params={"actor_id": user_id},
            json={"before_key": None, "target_status": "in_progress"},
        )
        assert reorder_resp.status_code == 200
        assert reorder_resp.json()["status"] == "in_progress"

        # Add comment
        comment_resp = e2e_client.post(
            f"/issues/{issue_key}/comments",
            params={"author_id": user_id},
            json={"body": "E2E comment test"},
        )
        assert comment_resp.status_code == 201
        assert comment_resp.json()["body"] == "E2E comment test"

        # Get issue with details
        get_resp = e2e_client.get(f"/issues/{issue_key}")
        assert get_resp.status_code == 200
        issue_detail = get_resp.json()
        assert issue_detail["status"] == "in_progress"
        assert len(issue_detail["comments"]) == 1

        # Check activity log
        activity_resp = e2e_client.get(f"/issues/{issue_key}/activity")
        assert activity_resp.status_code == 200
        activity = activity_resp.json()
        actions = [log["action"] for log in activity]
        assert "created" in actions
        assert "status_changed" in actions

    def test_issue_links(
        self, e2e_client: httpx.Client, e2e_user: dict[str, str]
    ) -> None:
        user_id = e2e_user["id"]

        # Create issue
        create_resp = e2e_client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "E2E Link Test Issue"},
        )
        issue_key = create_resp.json()["key"]

        # Add link
        link_resp = e2e_client.post(
            f"/issues/{issue_key}/links",
            params={"actor_id": user_id},
            json={"url": "https://github.com/test/pr/123", "label": "PR"},
        )
        assert link_resp.status_code == 201
        assert link_resp.json()["url"] == "https://github.com/test/pr/123"

        # Verify link in issue detail
        get_resp = e2e_client.get(f"/issues/{issue_key}")
        assert len(get_resp.json()["links"]) == 1


@pytest.mark.e2e
class TestErrorHandlingE2E:
    """Test error handling via real HTTP."""

    def test_nonexistent_user(self, e2e_client: httpx.Client) -> None:
        from uuid import uuid4

        resp = e2e_client.get(f"/users/{uuid4()}")
        assert resp.status_code == 404

    def test_nonexistent_issue(self, e2e_client: httpx.Client) -> None:
        resp = e2e_client.get("/issues/SYN-99999")
        assert resp.status_code == 404

    def test_duplicate_email(self, e2e_client: httpx.Client) -> None:
        unique_id = uuid.uuid4().hex[:8]
        email = f"e2e_duplicate_{unique_id}@test.com"
        e2e_client.post(
            "/users/",
            json={"name": "First", "email": email, "role": "dev"},
        )
        resp = e2e_client.post(
            "/users/",
            json={"name": "Second", "email": email, "role": "dev"},
        )
        assert resp.status_code == 400

    def test_invalid_status_transition(self, e2e_client: httpx.Client) -> None:
        # Create user and issue
        unique_id = uuid.uuid4().hex[:8]
        user_resp = e2e_client.post(
            "/users/",
            json={
                "name": "Status Test",
                "email": f"e2e_status_{unique_id}@test.com",
                "role": "dev",
            },
        )
        user_id = user_resp.json()["id"]

        issue_resp = e2e_client.post(
            "/issues/",
            params={"created_by_id": user_id},
            json={"title": "Status Test Issue"},
        )
        issue_key = issue_resp.json()["key"]

        # Try invalid status via reorder
        reorder_resp = e2e_client.post(
            f"/issues/{issue_key}/reorder",
            params={"actor_id": user_id},
            json={"before_key": None, "target_status": "invalid_status"},
        )
        assert reorder_resp.status_code == 422
