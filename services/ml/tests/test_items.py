"""POST /items: an organizer's event (S12) is recommended without retraining."""

from typing import Any

from fastapi.testclient import TestClient

from tests.support import recommend

ROCK_NIGHT: dict[str, Any] = {
    "id": "rock-pe-plaja",
    "name": "Rock pe plajă",
    "description": "Chitări, mosh pit și bere rece, lângă mare.",
    "tags": ["rock", "mosh", "noapte", "bere"],
    "energy": 5,
    "groupFit": {"solo": 0.6, "cuplu": 0.6, "prieteni": 1.0, "familie": 0.2},
    "priceTotalCents": 5900,
    "start": "2027-08-20T18:00:00+03:00",
    "end": "2027-08-21T23:59:00+03:00",
}
ROCKER: dict[str, Any] = {
    "answers": {"energy": "mosh", "group": "prieteni", "sound": ["rock"]},
    "budgetEur": 130,
    "liked": [],
    "disliked": [],
    "context": {},
    "k": 4,
    "locale": "ro",
}


def test_an_added_item_is_recommended_without_retraining(client: TestClient) -> None:
    created = client.post("/items", json=ROCK_NIGHT)
    updated = client.post("/items", json=ROCK_NIGHT | {"name": "Rock pe plajă, ediția 2"})
    assert (created.status_code, created.json()) == (201, {"id": "rock-pe-plaja", "created": True})
    assert (updated.status_code, updated.json()) == (200, {"id": "rock-pe-plaja", "created": False})
    items = recommend(client, ROCKER)
    assert "rock-pe-plaja" in [item["eventId"] for item in items]


def test_an_invalid_item_is_rejected(client: TestClient) -> None:
    assert client.post("/items", json=ROCK_NIGHT | {"energy": 9}).status_code == 422
    assert client.post("/items", json=ROCK_NIGHT | {"end": "2027-08-19T23:00:00+03:00"}).status_code == 422
