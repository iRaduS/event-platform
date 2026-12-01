"""The hidden utility behind the simulated sessions: a linear score the ranker in S4 has to rediscover.

u = 1.6 sound_match + 0.8 vibe_match + 1.0 group_fit + 0.8 budget_fit - 1.2 energy_gap + N(0, 0.5)
"""

from dataclasses import dataclass
from typing import Any

ENERGY_TARGET = {"chill": 1.5, "dans": 4.0, "mosh": 5.0}
WEIGHTS = {"sound_match": 1.6, "vibe_match": 0.8, "group_fit": 1.0, "budget_fit": 0.8, "energy_gap": -1.2}
NOISE_SD = 0.5
OVER_BUDGET_PENALTY = 2.0  # budget fit falls to 0 at 50 % over budget


@dataclass(frozen=True)
class Taste:
    energy: str
    group: str
    sound: tuple[str, ...]
    budget_eur: int


def components(taste: Taste, vibe: dict[str, float], event: dict[str, Any], entry_eur: float) -> dict[str, float]:
    """Each term in [0, 1]; vibe weights are the persona's hidden preferences, never part of the answers."""
    tags = set(event["tags"])
    overrun = max(0.0, entry_eur / taste.budget_eur - 1.0)
    return {
        "sound_match": len(tags.intersection(taste.sound)) / len(taste.sound),
        "vibe_match": min(1.0, sum(weight for tag, weight in vibe.items() if tag in tags)),
        "group_fit": event["group_fit"][taste.group],
        "budget_fit": max(0.0, 1.0 - OVER_BUDGET_PENALTY * overrun),
        "energy_gap": abs(event["energy"] - ENERGY_TARGET[taste.energy]) / 4.0,
    }


def utility(taste: Taste, vibe: dict[str, float], event: dict[str, Any], entry_eur: float) -> float:
    """Noise-free part of the utility; sessions add N(0, NOISE_SD) per impression."""
    parts = components(taste, vibe, event, entry_eur)
    return sum(WEIGHTS[name] * value for name, value in parts.items())
