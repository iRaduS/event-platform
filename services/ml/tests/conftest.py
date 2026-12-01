"""Train once per test run into a temporary directory, so the tests never depend on a stale artifacts/."""

from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app import create_app
from dataset.files import DEFAULT_OUT, load_json
from train import run


@pytest.fixture(scope="session")
def artifacts_dir(tmp_path_factory: pytest.TempPathFactory) -> Path:
    directory = tmp_path_factory.mktemp("artifacts")
    run(DEFAULT_OUT, directory)
    return directory


@pytest.fixture(scope="session")
def metrics(artifacts_dir: Path) -> dict[str, Any]:
    return load_json(artifacts_dir / "metrics.json")


@pytest.fixture
def client(artifacts_dir: Path) -> Iterator[TestClient]:
    """A fresh app per test: POST /items changes the catalog."""
    with TestClient(create_app(artifacts_dir)) as test_client:
        yield test_client
