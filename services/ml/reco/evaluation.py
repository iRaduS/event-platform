"""Offline metrics on held-out sessions: AUC, NDCG@3 and per-persona hit@3, for the model and two baselines."""

from collections import Counter
from collections.abc import Callable, Mapping, Sequence
from typing import Any

import numpy as np
from sklearn.metrics import ndcg_score, roc_auc_score
from sklearn.pipeline import Pipeline

from features import FEATURES, Profile
from reco.sessions import Rows, profile_of

K = 3
# What a person would write without data: equal weights on what you asked for, who you come with,
# what you can pay and how far the energy is from yours. No text similarity, no popularity.
HAND_SET_WEIGHTS = {"tag_overlap": 1.0, "group_fit": 1.0, "budget_fit": 1.0, "energy_gap": -1.0}

Scorer = Callable[[np.ndarray], np.ndarray]


def scorers(ranker: Pipeline) -> dict[str, Scorer]:
    hand_set = np.array([HAND_SET_WEIGHTS.get(name, 0.0) for name in FEATURES])
    popularity = FEATURES.index("popularity")
    return {
        "model": lambda rows: ranker.predict_proba(rows)[:, 1],
        "popularity": lambda rows: rows[:, popularity],
        # Equal sums are common here; rounding keeps them exact ties whatever order the platform's BLAS adds in.
        "hand_set": lambda rows: np.round(rows @ hand_set, 9),
    }


def offline_metrics(rows: Rows, scorer_of: Mapping[str, Scorer]) -> dict[str, dict[str, float]]:
    every_session = np.ones(len(rows.personas), dtype=bool)
    return {
        "auc": {name: float(roc_auc_score(rows.labels, scorer(rows.features))) for name, scorer in scorer_of.items()},
        "ndcg_at_3": {name: _ndcg(rows, scorer, every_session) for name, scorer in scorer_of.items()},
    }


def persona_report(
    personas: Sequence[dict[str, Any]],
    test_sessions: Sequence[dict[str, Any]],
    rows: Rows,
    scorer_of: Mapping[str, Scorer],
    catalog_features: Callable[[Profile], np.ndarray],
    ids: Sequence[str],
) -> dict[str, dict[str, Any]]:
    """Per persona: the event its held-out sessions bought most, and whether each scorer puts it in the top 3
    of the whole catalog for the persona's own answers and budget."""
    report: dict[str, dict[str, Any]] = {}
    for persona in personas:
        bought = Counter(
            session["purchased_event_id"]
            for session in test_sessions
            if session["persona_id"] == persona["id"] and session["purchased_event_id"]
        )
        target, count = bought.most_common(1)[0]
        features = catalog_features(profile_of(persona["answers"], persona["budget_eur"]))
        top = {name: _top(ids, scorer(features)) for name, scorer in scorer_of.items()}
        mine = np.array([persona_id == persona["id"] for persona_id in rows.personas])
        report[persona["id"]] = {
            "label": persona["label"],
            "target": target,
            "target_share": count / bought.total(),
            "top3": top,
            "hit_at_3": {name: target in ranked for name, ranked in top.items()},
            "ndcg_at_3": {name: _ndcg(rows, scorer, mine) for name, scorer in scorer_of.items()},
        }
    return report


def _top(ids: Sequence[str], scores: np.ndarray) -> list[str]:
    return [ids[int(index)] for index in np.argsort(-scores, kind="stable")[:K]]


def _ndcg(rows: Rows, scorer: Scorer, keep: np.ndarray) -> float:
    labels = rows.labels.reshape(len(rows.personas), -1)
    keep = keep & labels.any(axis=1)  # NDCG is undefined for a session without a click
    scores = scorer(rows.features).reshape(labels.shape)
    return float(ndcg_score(labels[keep], scores[keep], k=K))
