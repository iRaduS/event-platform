"""sessions.jsonl: 5,000 simulated sessions, each with 12 impressions and at most one purchase.

Every session starts from a persona, perturbs its answers (the noisy persona), shows 12 of the 17 events in
uniformly random order, then clicks, saves and buys from the hidden utility with a position bias on clicks.
The random display order keeps position independent of the item, so the bias is noise S4 can ignore or undo.
"""

import math
from typing import Any

import numpy as np

from dataset.personas import VIBE_PREFERENCES
from dataset.utility import NOISE_SD, Taste, utility

SESSIONS = 5000
IMPRESSIONS = 12
SLOPE = 2.0
CLICK_MIDPOINT = 2.5
SAVE_MIDPOINT = 3.2
BUY_THRESHOLD = 2.2
BUDGET_STRETCH = 1.2  # a buyer accepts an entry price up to 20 % over the stated budget
ENERGY_SHIFT_P, GROUP_SWAP_P, SOUND_DROP_P, SOUND_ADD_P = 0.15, 0.10, 0.10, 0.25
BUDGET_LOG_SD = 0.2


def simulate(
    seed: dict[str, Any],
    personas: list[dict[str, Any]],
    events: list[dict[str, Any]],
    entry_eur: dict[str, float],
    rng: np.random.Generator,
) -> list[dict[str, Any]]:
    """Exactly SESSIONS / 8 sessions per persona, in shuffled order."""
    order = rng.permutation(np.repeat(np.arange(len(personas)), SESSIONS // len(personas)))
    return [
        _session(number, personas[index], seed["vocabulary"], events, entry_eur, rng)
        for number, index in enumerate(order, start=1)
    ]


def examination(position: int) -> float:
    """Probability that an impression is looked at, by 1-based position."""
    return position**-0.5


def _session(
    number: int,
    persona: dict[str, Any],
    vocabulary: dict[str, list[str]],
    events: list[dict[str, Any]],
    entry_eur: dict[str, float],
    rng: np.random.Generator,
) -> dict[str, Any]:
    taste = _noisy_taste(persona, vocabulary, rng)
    vibe = VIBE_PREFERENCES[persona["id"]]
    impressions, affordable_clicks = [], []
    for position, index in enumerate(rng.permutation(len(events))[:IMPRESSIONS], start=1):
        event = events[index]
        score = utility(taste, vibe, event, entry_eur[event["id"]]) + rng.normal(0.0, NOISE_SD)
        clicked = rng.random() < examination(position) * _sigmoid(score - CLICK_MIDPOINT)
        saved = clicked and rng.random() < _sigmoid(score - SAVE_MIDPOINT)
        impressions.append({"event_id": event["id"], "position": position, "clicked": clicked, "saved": saved})
        if clicked and entry_eur[event["id"]] <= BUDGET_STRETCH * taste.budget_eur:
            affordable_clicks.append((score, event["id"]))
    best = max(affordable_clicks, default=None)
    return {
        "session_id": f"sim-{number:05d}",
        "persona_id": persona["id"],
        "answers": {"energy": taste.energy, "group": taste.group, "sound": list(taste.sound)},
        "budget_eur": taste.budget_eur,
        "impressions": impressions,
        "purchased_event_id": best[1] if best and best[0] >= BUY_THRESHOLD else None,
    }


def _noisy_taste(persona: dict[str, Any], vocabulary: dict[str, list[str]], rng: np.random.Generator) -> Taste:
    answers = persona["answers"]
    energy, group, sound = answers["energy"], answers["group"], list(answers["sound"])
    if rng.random() < ENERGY_SHIFT_P:
        levels = vocabulary["energy"]
        at = levels.index(energy)
        energy = _pick([levels[i] for i in (at - 1, at + 1) if 0 <= i < len(levels)], rng)
    if rng.random() < GROUP_SWAP_P:
        group = _pick([other for other in vocabulary["group"] if other != group], rng)
    if len(sound) > 1 and rng.random() < SOUND_DROP_P:
        sound.remove(_pick(sound, rng))
    if rng.random() < SOUND_ADD_P:
        sound.append(_pick([other for other in vocabulary["sound"] if other not in sound], rng))
    budget = 5 * round(persona["budget_eur"] * math.exp(rng.normal(0.0, BUDGET_LOG_SD)) / 5)
    return Taste(energy, group, tuple(sound), budget)


def _pick(options: list[str], rng: np.random.Generator) -> str:
    return options[int(rng.integers(len(options)))]


def _sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-SLOPE * x))
