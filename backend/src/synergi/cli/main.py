import typer

from synergi.cli.issues import app as issues_app
from synergi.cli.users import app as users_app

app = typer.Typer(help="Synergi CLI - Agent-friendly issue tracker")

app.add_typer(users_app, name="users")
app.add_typer(issues_app, name="issues")


@app.command()
def version() -> None:
    """Show version."""
    typer.echo("Synergi v0.1.0")


if __name__ == "__main__":
    app()
