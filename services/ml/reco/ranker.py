"""The re-ranker: mean imputation, standard scaling and a logistic regression over the six features.

Scaling first makes each weight the log-odds change per standard deviation, so weights compare across
features, and weight times standardized value is how much a feature lifted one item: the reasons use it.
"""

from dataclasses import dataclass

import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from features import FEATURES, SEED


def make_ranker() -> Pipeline:
    return Pipeline([
        ("impute", SimpleImputer(strategy="mean")),
        ("scale", StandardScaler()),
        ("model", LogisticRegression(random_state=SEED)),
    ])


@dataclass(frozen=True)
class Scores:
    probability: np.ndarray  # (items,) estimated click probability
    contributions: np.ndarray  # (items, features) log-odds over the average training impression


def score(ranker: Pipeline, features: np.ndarray) -> Scores:
    standardized = ranker[:-1].transform(features)
    model: LogisticRegression = ranker.named_steps["model"]
    return Scores(model.predict_proba(standardized)[:, 1], standardized * model.coef_[0])


def weights(ranker: Pipeline) -> dict[str, dict[str, float]]:
    """Per feature: the weight per standard deviation, and per unit of the raw feature."""
    model: LogisticRegression = ranker.named_steps["model"]
    scale: StandardScaler = ranker.named_steps["scale"]
    deviations = np.asarray(scale.scale_, dtype=float)
    return {
        name: {"per_sd": float(coef), "per_unit": float(coef / sd)}
        for name, coef, sd in zip(FEATURES, model.coef_[0], deviations, strict=True)
    }


def intercept(ranker: Pipeline) -> float:
    model: LogisticRegression = ranker.named_steps["model"]
    return float(np.asarray(model.intercept_).item())
