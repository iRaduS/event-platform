"""Held-out metrics written by train.py, and the model card that serves them."""

from typing import Any

from fastapi.testclient import TestClient

from features import FEATURES


def test_hit_at_3_for_at_least_six_of_eight_personas(metrics: dict[str, Any]) -> None:
    personas = metrics["personas"]
    hits = [persona_id for persona_id, persona in personas.items() if persona["hit_at_3"]["model"]]
    assert len(personas) == 8
    assert len(hits) >= 6, f"hits: {hits}"


def test_model_beats_the_popularity_baseline_on_ndcg_at_3(metrics: dict[str, Any]) -> None:
    ndcg = metrics["metrics"]["ndcg_at_3"]
    assert ndcg["model"] > ndcg["popularity"]


def test_model_card_shows_every_learned_weight(client: TestClient) -> None:
    card = client.get("/model").json()
    assert card["simulated"] is True
    assert set(card["model"]["weights"]) == set(FEATURES)
