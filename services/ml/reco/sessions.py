"""Training rows from the simulated sessions: one (session, item) row per impression."""

from collections import Counter
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Any

import numpy as np
from sklearn.model_selection import train_test_split

from features import SEED, Profile, feature_matrix, user_vector
from reco.items import Item

TEST_SHARE = 0.2


@dataclass(frozen=True)
class Rows:
    features: np.ndarray  # (impressions, features), in session order
    labels: np.ndarray  # 1 when the impression was clicked or saved
    personas: list[str]  # persona of each session


def split_by_session(sessions: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """80/20 over whole sessions, so no session has rows on both sides; stratified by persona."""
    personas = [session["persona_id"] for session in sessions]
    train, test = train_test_split(
        np.arange(len(sessions)), test_size=TEST_SHARE, random_state=SEED, stratify=personas
    )
    return [sessions[index] for index in train], [sessions[index] for index in test]


def click_rates(sessions: Sequence[dict[str, Any]]) -> dict[str, float]:
    """Clicks per impression for each event: the popularity feature, from training sessions only."""
    shown: Counter[str] = Counter()
    clicked: Counter[str] = Counter()
    for session in sessions:
        for impression in session["impressions"]:
            shown[impression["event_id"]] += 1
            clicked[impression["event_id"]] += impression["clicked"]
    return {event_id: clicked[event_id] / count for event_id, count in shown.items()}


def profile_of(answers: Mapping[str, Any], budget_eur: int) -> Profile:
    return Profile(answers["energy"], answers["group"], tuple(answers["sound"]), budget_eur)


def profile_features(
    profile: Profile, items: Sequence[Item], vectors: np.ndarray, tag_vectors: Mapping[str, np.ndarray]
) -> np.ndarray:
    """Features of every item for a quiz-only profile, as in the sessions: no liked or disliked items."""
    user = user_vector([tag_vectors[sound] for sound in profile.sound], [], [])
    return feature_matrix(profile, user, items, vectors)


def session_rows(
    sessions: Sequence[dict[str, Any]],
    items: Sequence[Item],
    vectors: np.ndarray,
    tag_vectors: Mapping[str, np.ndarray],
) -> Rows:
    position = {item.id: index for index, item in enumerate(items)}
    blocks: list[np.ndarray] = []
    labels: list[bool] = []
    for session in sessions:
        catalog = profile_features(profile_of(session["answers"], session["budget_eur"]), items, vectors, tag_vectors)
        impressions = session["impressions"]
        blocks.append(catalog[[position[impression["event_id"]] for impression in impressions]])
        labels += [impression["clicked"] or impression["saved"] for impression in impressions]
    return Rows(np.vstack(blocks), np.array(labels, dtype=int), [session["persona_id"] for session in sessions])
