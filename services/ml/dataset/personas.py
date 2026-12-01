"""personas.json: the 8 seed personas, completed with synthetic tag preferences.

Sound tags from the quiz answers weigh 1.0. Vibe weights are invented and never shown in the quiz, so for
the ranker they act as hidden taste that only surfaces through clicks.
"""

from typing import Any

VIBE_PREFERENCES: dict[str, dict[str, float]] = {
    "curios-tiktok": {"noapte": 0.8, "lasere": 0.6, "plaja": 0.4},
    "gasca-cluj": {"noapte": 0.8, "camping": 0.7, "bere": 0.5},
    "familie-copil": {"copii": 1.0, "relax": 0.7, "plaja": 0.6, "mancare": 0.4},
    "fan-bp": {"noapte": 0.9, "camping": 0.6, "vip": 0.4},
    "cuplu-weekend": {"apus": 1.0, "mancare": 0.7, "relax": 0.6, "stand-up": 0.4},
    "raver-nebula": {"noapte": 1.0, "lasere": 0.8},
    "fana-kpop": {"lasere": 0.5, "noapte": 0.4, "copii": 0.2},
    "rocker": {"bere": 0.9, "noapte": 0.6, "camping": 0.4},
}


def build_personas(seed: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        {
            "id": persona["id"],
            "label": persona["label"],
            "answers": persona["answers"],
            "budget_eur": persona["budget_eur"],
            "tag_preferences": _sound_weights(persona) | VIBE_PREFERENCES[persona["id"]],
        }
        for persona in seed["personas_seed"]
    ]


def _sound_weights(persona: dict[str, Any]) -> dict[str, float]:
    return {sound: 1.0 for sound in persona["answers"]["sound"]}
