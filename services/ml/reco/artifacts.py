"""artifacts/: what train.py writes and app.py loads. Built by `make train` and at image build, never downloaded."""

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.pipeline import Pipeline

from dataset.files import load_json, write_json, write_text
from features import TextSpace
from reco.items import Item, item_from_json, item_to_json

ARTIFACTS_DIR = Path(__file__).resolve().parents[1] / "artifacts"


@dataclass(frozen=True)
class Artifacts:
    space: TextSpace
    ranker: Pipeline
    items: list[Item]
    vectors: np.ndarray  # items.npy: one unit-length row per item, in catalog order
    metrics: dict[str, Any]  # metrics.json, served as the model card by GET /model


def save(directory: Path, artifacts: Artifacts, model_card: str) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    joblib.dump(artifacts.space.vectorizer, directory / "vectorizer.joblib")
    joblib.dump(artifacts.space.svd, directory / "svd.joblib")
    joblib.dump(artifacts.ranker, directory / "ranker.joblib")
    np.save(directory / "items.npy", artifacts.vectors)
    write_json(directory / "catalog.json", [item_to_json(item) for item in artifacts.items])
    write_json(directory / "metrics.json", artifacts.metrics)
    write_text(directory / "MODEL_CARD.md", model_card)


def load(directory: Path) -> Artifacts:
    return Artifacts(
        space=TextSpace(joblib.load(directory / "vectorizer.joblib"), joblib.load(directory / "svd.joblib")),
        ranker=joblib.load(directory / "ranker.joblib"),
        items=[item_from_json(record) for record in load_json(directory / "catalog.json")],
        vectors=np.load(directory / "items.npy"),
        metrics=load_json(directory / "metrics.json"),
    )
