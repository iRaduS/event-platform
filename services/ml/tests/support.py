"""Request bodies and a helper shared by the route tests."""

from typing import Any

from fastapi.testclient import TestClient

GASCA_CLUJ: dict[str, Any] = {
    "answers": {"energy": "dans", "group": "prieteni", "sound": ["latino", "electronic"]},
    "budgetEur": 150,
    "liked": [],
    "disliked": [],
    "context": {},
    "k": 4,
    "locale": "ro",
}


def recommend(client: TestClient, body: dict[str, Any]) -> list[dict[str, Any]]:
    response = client.post("/recommend", json=body)
    assert response.status_code == 200, response.text
    return response.json()["items"]
