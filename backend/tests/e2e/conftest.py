"""E2E test fixtures - real database, real server, no mocks."""

import os
import socket
import subprocess
import sys
import tempfile
import time
from collections.abc import Generator
from pathlib import Path

import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from synergi.models import Base


def _find_free_port() -> int:
    """Find a free port for the test server."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("", 0))
        return s.getsockname()[1]


def _wait_for_server(url: str, timeout: float = 10.0) -> bool:
    """Wait for server to be ready."""
    start = time.time()
    while time.time() - start < timeout:
        try:
            response = httpx.get(f"{url}/health", timeout=1.0)
            if response.status_code == 200:
                return True
        except httpx.ConnectError:
            time.sleep(0.1)
    return False


@pytest.fixture(scope="session")
def e2e_db_path() -> Generator[Path, None, None]:
    """Create a real SQLite database file for E2E tests."""
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "e2e_test.db"
        engine = create_engine(f"sqlite:///{db_path}")
        Base.metadata.create_all(engine)
        yield db_path


@pytest.fixture(scope="session")
def e2e_server(e2e_db_path: Path) -> Generator[str, None, None]:
    """Start a real uvicorn server for E2E tests."""
    port = _find_free_port()
    base_url = f"http://127.0.0.1:{port}"

    env = os.environ.copy()
    env["DATABASE_URL"] = f"sqlite:///{e2e_db_path}"

    proc = subprocess.Popen(  # noqa: S603 - trusted input in test fixture
        [
            sys.executable,
            "-m",
            "uvicorn",
            "synergi.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
        ],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        cwd=Path(__file__).parent.parent.parent,
    )

    try:
        if not _wait_for_server(base_url):
            stdout, stderr = proc.communicate(timeout=1)
            msg = f"Server failed to start:\n{stdout.decode()}\n{stderr.decode()}"
            raise RuntimeError(msg)
        yield base_url
    finally:
        proc.terminate()
        proc.wait(timeout=5)


@pytest.fixture(scope="session")
def e2e_client(e2e_server: str) -> Generator[httpx.Client, None, None]:
    """HTTP client for E2E tests."""
    with httpx.Client(base_url=e2e_server, timeout=10.0) as client:
        yield client


@pytest.fixture(scope="session")
def e2e_db_session(
    e2e_db_path: Path,
) -> Generator[sessionmaker[Session], None, None]:
    """Session factory for direct DB access in E2E tests."""
    engine = create_engine(f"sqlite:///{e2e_db_path}")
    factory: sessionmaker[Session] = sessionmaker(
        autocommit=False, autoflush=False, bind=engine
    )
    yield factory
