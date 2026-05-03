"""User CLI commands — uses same UserService as API."""

import json
from typing import Any

import typer

from synergi.core.database import SessionLocal
from synergi.domain.errors import UserNotFoundError
from synergi.schemas import UserCreate
from synergi.services import UserService

app = typer.Typer(help="User management")


def _user_to_dict(user: Any) -> dict[str, Any]:
    return {
        "id": str(user.id),
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "created_at": user.created_at.isoformat(),
    }


@app.command("list")
def list_users() -> None:
    """List all users."""
    with SessionLocal() as db:
        users = UserService(db).list_users()
        output = [_user_to_dict(u) for u in users]
        typer.echo(json.dumps(output, indent=2))


@app.command("create")
def create_user(
    name: str = typer.Option(..., help="User name"),
    email: str = typer.Option(..., help="User email"),
    role: str = typer.Option("member", help="User role"),
) -> None:
    """Create a new user."""
    with SessionLocal() as db:
        service = UserService(db)
        try:
            user = service.create_user(UserCreate(name=name, email=email, role=role))
            typer.echo(json.dumps({"id": str(user.id), "name": user.name}))
        except ValueError as e:
            typer.echo(f"Error: {e}", err=True)
            raise typer.Exit(1) from e


@app.command("get")
def get_user(user_id: str = typer.Argument(..., help="User ID (UUID)")) -> None:
    """Get a user by ID."""
    from uuid import UUID

    with SessionLocal() as db:
        try:
            user = UserService(db).get_user(UUID(user_id))
            typer.echo(json.dumps(_user_to_dict(user), indent=2))
        except UserNotFoundError as e:
            typer.echo(f"Error: {e}", err=True)
            raise typer.Exit(1) from e


@app.command("delete")
def delete_user(user_id: str = typer.Argument(..., help="User ID (UUID)")) -> None:
    """Delete a user."""
    from uuid import UUID

    with SessionLocal() as db:
        try:
            UserService(db).delete_user(UUID(user_id))
            typer.echo(json.dumps({"deleted": user_id}))
        except UserNotFoundError as e:
            typer.echo(f"Error: {e}", err=True)
            raise typer.Exit(1) from e
