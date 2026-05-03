"""Issue CLI commands — uses same IssueService as API."""

import json
from typing import Any
from uuid import UUID

import typer

from synergi.core.database import SessionLocal
from synergi.domain.errors import IssueNotFoundError, UserNotFoundError
from synergi.models import Issue, Priority, Status
from synergi.schemas import CommentCreate, IssueCreate, IssueUpdate, LinkCreate
from synergi.services import IssueService

app = typer.Typer(help="Issue management")


def _issue_to_dict(issue: Issue) -> dict[str, Any]:
    return {
        "id": str(issue.id),
        "key": issue.key,
        "title": issue.title,
        "description": issue.description,
        "status": issue.status.value,
        "priority": issue.priority.value,
        "assignee_id": str(issue.assignee_id) if issue.assignee_id else None,
        "created_by_id": str(issue.created_by_id),
        "created_at": issue.created_at.isoformat(),
        "updated_at": issue.updated_at.isoformat(),
    }


def _handle_error(e: Exception) -> None:
    typer.echo(f"Error: {e}", err=True)
    raise typer.Exit(1) from e


@app.command("list")
def list_issues(
    status: str | None = typer.Option(None, help="Filter by status"),
    assignee: str | None = typer.Option(None, help="Filter by assignee ID"),
) -> None:
    """List issues."""
    with SessionLocal() as db:
        issues = IssueService(db).list_issues(
            status=Status(status) if status else None,
            assignee_id=UUID(assignee) if assignee else None,
        )
        output = [_issue_to_dict(i) for i in issues]
        typer.echo(json.dumps(output, indent=2))


@app.command("create")
def create_issue(
    title: str = typer.Option(..., help="Issue title"),
    created_by: str = typer.Option(..., help="Creator user ID"),
    description: str | None = typer.Option(None, help="Issue description"),
    priority: str = typer.Option("p1", help="Priority (p0, p1, p2)"),
    assignee: str | None = typer.Option(None, help="Assignee user ID"),
) -> None:
    """Create a new issue."""
    with SessionLocal() as db:
        try:
            issue = IssueService(db).create_issue(
                IssueCreate(
                    title=title,
                    description=description,
                    priority=Priority(priority),
                    assignee_id=UUID(assignee) if assignee else None,
                ),
                created_by_id=UUID(created_by),
            )
            typer.echo(json.dumps(_issue_to_dict(issue), indent=2))
        except (IssueNotFoundError, UserNotFoundError) as e:
            _handle_error(e)


@app.command("get")
def get_issue(key: str = typer.Argument(..., help="Issue key (e.g., SYN-1)")) -> None:
    """Get issue details."""
    with SessionLocal() as db:
        try:
            issue = IssueService(db).get_issue(key)
            output = _issue_to_dict(issue)
            output["assignee"] = (
                {"id": str(issue.assignee.id), "name": issue.assignee.name}
                if issue.assignee
                else None
            )
            output["created_by"] = {
                "id": str(issue.created_by.id),
                "name": issue.created_by.name,
            }
            output["comments"] = [
                {
                    "id": str(c.id),
                    "body": c.body,
                    "author": {"id": str(c.author.id), "name": c.author.name},
                    "created_at": c.created_at.isoformat(),
                }
                for c in issue.comments
            ]
            output["links"] = [
                {"id": str(link.id), "url": link.url, "label": link.label}
                for link in issue.links
            ]
            typer.echo(json.dumps(output, indent=2))
        except IssueNotFoundError as e:
            _handle_error(e)


@app.command("update")
def update_issue(
    key: str = typer.Argument(..., help="Issue key"),
    actor: str = typer.Option(..., help="Actor user ID"),
    title: str | None = typer.Option(None, help="New title"),
    description: str | None = typer.Option(None, help="New description"),
    priority: str | None = typer.Option(None, help="New priority"),
    assignee: str | None = typer.Option(None, help="New assignee ID (or 'none')"),
) -> None:
    """Update issue metadata. For status transitions, use ``reorder``."""
    with SessionLocal() as db:
        try:
            update_data: dict[str, Any] = {}
            if title:
                update_data["title"] = title
            if description is not None:
                update_data["description"] = description
            if priority:
                update_data["priority"] = Priority(priority)
            if assignee is not None:
                update_data["assignee_id"] = (
                    None if assignee.lower() == "none" else UUID(assignee)
                )

            issue = IssueService(db).update_issue(
                key, IssueUpdate(**update_data), UUID(actor)
            )
            typer.echo(json.dumps(_issue_to_dict(issue), indent=2))
        except (IssueNotFoundError, UserNotFoundError) as e:
            _handle_error(e)


@app.command("reorder")
def reorder_issue(
    key: str = typer.Argument(..., help="Issue key to move"),
    actor: str = typer.Option(..., help="Actor user ID"),
    before: str | None = typer.Option(
        None, help="Insert above this issue key; omit to append at bottom"
    ),
    status: str | None = typer.Option(
        None, help="Move to this status (todo|in_progress|done)"
    ),
) -> None:
    """Reorder an issue within its column or move it across columns."""
    with SessionLocal() as db:
        try:
            target_status = Status(status) if status else None
            issue = IssueService(db).reorder_issue(
                key,
                before_key=before,
                actor_id=UUID(actor),
                target_status=target_status,
            )
            typer.echo(json.dumps(_issue_to_dict(issue), indent=2))
        except (IssueNotFoundError, UserNotFoundError) as e:
            _handle_error(e)


@app.command("comment")
def add_comment(
    key: str = typer.Argument(..., help="Issue key"),
    author: str = typer.Option(..., help="Author user ID"),
    body: str = typer.Option(..., help="Comment text"),
) -> None:
    """Add a comment to an issue."""
    with SessionLocal() as db:
        try:
            comment = IssueService(db).add_comment(
                key, CommentCreate(body=body), UUID(author)
            )
            typer.echo(
                json.dumps(
                    {
                        "id": str(comment.id),
                        "body": comment.body,
                        "author_id": str(comment.author_id),
                        "created_at": comment.created_at.isoformat(),
                    }
                )
            )
        except (IssueNotFoundError, UserNotFoundError) as e:
            _handle_error(e)


@app.command("link")
def add_link(
    key: str = typer.Argument(..., help="Issue key"),
    actor: str = typer.Option(..., help="Actor user ID"),
    url: str = typer.Option(..., help="Link URL"),
    label: str | None = typer.Option(None, help="Link label"),
) -> None:
    """Add a link to an issue."""
    with SessionLocal() as db:
        try:
            link = IssueService(db).add_link(
                key,
                LinkCreate(url=url, label=label),
                UUID(actor),
            )
            typer.echo(
                json.dumps(
                    {
                        "id": str(link.id),
                        "url": link.url,
                        "label": link.label,
                        "created_at": link.created_at.isoformat(),
                    }
                )
            )
        except (IssueNotFoundError, UserNotFoundError) as e:
            _handle_error(e)


@app.command("activity")
def get_activity(key: str = typer.Argument(..., help="Issue key")) -> None:
    """Get issue activity log."""
    with SessionLocal() as db:
        try:
            logs = IssueService(db).get_activity(key)
            output = [
                {
                    "id": str(log.id),
                    "action": log.action.value,
                    "actor": {"id": str(log.actor.id), "name": log.actor.name},
                    "old_value": log.old_value,
                    "new_value": log.new_value,
                    "created_at": log.created_at.isoformat(),
                }
                for log in logs
            ]
            typer.echo(json.dumps(output, indent=2))
        except IssueNotFoundError as e:
            _handle_error(e)
