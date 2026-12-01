"""Train the re-ranker on the simulated sessions and write services/ml/artifacts/ (PLAN.md S4).

Run from services/ml: python train.py. Deterministic: fixed seeds, the same data gives the same metrics.
"""

import argparse
from dataclasses import replace
from functools import partial
from pathlib import Path
from typing import Any, get_args

from dataset.files import DEFAULT_OUT
from features import SVD_DIMENSIONS, fit_text_space
from reco.artifacts import ARTIFACTS_DIR, Artifacts, save
from reco.evaluation import HAND_SET_WEIGHTS, offline_metrics, persona_report, scorers
from reco.model_card import FEATURE_NOTES, render_model_card, summary_lines
from reco.ranker import intercept, make_ranker, weights
from reco.schemas import Sound
from reco.seed import load_seed_data
from reco.sessions import TEST_SHARE, click_rates, profile_features, session_rows, split_by_session


def run(data_dir: Path, out_dir: Path) -> dict[str, Any]:
    """Train, evaluate on held-out sessions, write the artifacts; returns metrics.json's content."""
    seed = load_seed_data(data_dir)
    space = fit_text_space([*seed.texts, *seed.posts])
    vectors = space.embed(seed.texts)
    train_sessions, test_sessions = split_by_session(seed.sessions)
    popularity = click_rates(train_sessions)
    items = [replace(item, popularity=popularity[item.id]) for item in seed.items]
    sounds = list(get_args(Sound))
    tag_vectors = dict(zip(sounds, space.embed(sounds), strict=True))
    train_rows = session_rows(train_sessions, items, vectors, tag_vectors)
    test_rows = session_rows(test_sessions, items, vectors, tag_vectors)
    ranker = make_ranker().fit(train_rows.features, train_rows.labels)

    scorer_of = scorers(ranker)
    catalog_features = partial(profile_features, items=items, vectors=vectors, tag_vectors=tag_vectors)
    metrics = _rounded({
        "simulated": True,
        "model": {
            "type": "logistic regression on standardized features; skipped answers imputed with the training mean",
            "features": FEATURE_NOTES,
            "weights": weights(ranker),
            "intercept": intercept(ranker),
            "text_space": {
                "tfidf": "words 1-2 + char_wb 3-5, fitted on item texts and posts",
                "svd_dimensions": SVD_DIMENSIONS,
                "explained_variance": float(space.svd.explained_variance_ratio_.sum()),
            },
        },
        "baselines": {"popularity": "click rate in training sessions", "hand_set": HAND_SET_WEIGHTS},
        "data": {
            "sessions": len(seed.sessions),
            "test_share": TEST_SHARE,
            "train_rows": len(train_rows.labels),
            "test_rows": len(test_rows.labels),
            "positive_rate": float(train_rows.labels.mean()),
        },
        "metrics": offline_metrics(test_rows, scorer_of),
        "personas": persona_report(
            seed.personas, test_sessions, test_rows, scorer_of, catalog_features, [item.id for item in items]
        ),
    })
    save(out_dir, Artifacts(space, ranker, items, vectors, metrics), render_model_card(metrics))
    return metrics


def _rounded(value: Any) -> Any:
    """Four decimals keep metrics.json readable and stable across platforms' last-digit float noise."""
    if isinstance(value, float):
        return round(value, 4)
    if isinstance(value, dict):
        return {key: _rounded(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_rounded(item) for item in value]
    return value


def main() -> None:
    parser = argparse.ArgumentParser(description="Train the recommender.")
    parser.add_argument("--data", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--out", type=Path, default=ARTIFACTS_DIR)
    args = parser.parse_args()
    metrics = run(args.data, args.out)
    print("\n".join(summary_lines(metrics)))
    print(f"train: wrote {args.out}")


if __name__ == "__main__":
    main()
