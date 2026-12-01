"""Features shared by training and serving: the text space, the user vector and the six ranker inputs.

The definitions mirror the signals in data/generated/DATASET_CARD.md, so the ranker can rediscover the
simulated taste: sound match is the share of chosen sounds found in the tags, budget fit falls to 0 at 50 %
over budget, and the energy gap is |energy - target| / 4. An unanswered question gives NaN, which the ranker's
imputer turns into the training mean: a skipped question neither helps nor hurts.
"""

from collections.abc import Sequence
from dataclasses import dataclass

import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import FeatureUnion

from reco.items import Item

FEATURES = ("cos_sim", "tag_overlap", "group_fit", "budget_fit", "energy_gap", "popularity")
SVD_DIMENSIONS = 64
DISLIKE_WEIGHT = 0.3
ENERGY_TARGET = {"chill": 1.5, "dans": 4.0, "mosh": 5.0}  # quiz answer -> level on the 1-5 energy scale
OVER_BUDGET_SLOPE = 2.0
SEED = 42


@dataclass(frozen=True)
class Profile:
    """The quiz answers and budget; None or empty where the question was skipped."""

    energy: str | None
    group: str | None
    sound: tuple[str, ...]
    budget_eur: int | None


@dataclass(frozen=True)
class TextSpace:
    """Words (1-2) and characters (3-5) TF-IDF, reduced by SVD; every embedding has unit length."""

    vectorizer: FeatureUnion
    svd: TruncatedSVD

    def embed(self, texts: Sequence[str]) -> np.ndarray:
        reduced: np.ndarray = self.svd.transform(self.vectorizer.transform(texts))
        norms = np.linalg.norm(reduced, axis=1, keepdims=True)
        return reduced / np.maximum(norms, 1e-12)


def fit_text_space(corpus: Sequence[str]) -> TextSpace:
    vectorizer = FeatureUnion([
        ("words", TfidfVectorizer(analyzer="word", ngram_range=(1, 2), sublinear_tf=True)),
        ("chars", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
    ])
    svd = TruncatedSVD(n_components=SVD_DIMENSIONS, random_state=SEED)
    svd.fit(vectorizer.fit_transform(corpus))
    return TextSpace(vectorizer, svd)


def item_text(name: str, description: str, tags: Sequence[str], captions: Sequence[str] = ()) -> str:
    return " ".join([name, description, " ".join(tags), *captions])


def user_vector(
    tags: Sequence[np.ndarray], liked: Sequence[np.ndarray], disliked: Sequence[np.ndarray]
) -> np.ndarray | None:
    """Mean of the chosen tag vectors and the liked items, minus 0.3 times the mean disliked item.

    Unit length, or None when the profile names no tag and no item.
    """
    positives = [*tags, *liked]
    vector = np.zeros(SVD_DIMENSIONS)
    if positives:
        vector += np.mean(positives, axis=0)
    if disliked:
        vector -= DISLIKE_WEIGHT * np.mean(disliked, axis=0)
    norm = float(np.linalg.norm(vector))
    return vector / norm if norm > 1e-9 else None


def feature_matrix(
    profile: Profile, user: np.ndarray | None, items: Sequence[Item], vectors: np.ndarray
) -> np.ndarray:
    """One row per item, one column per name in FEATURES."""
    rows = np.full((len(items), len(FEATURES)), np.nan)
    if user is not None:
        rows[:, 0] = vectors @ user
    for row, item in zip(rows, items, strict=True):
        if profile.sound:
            row[1] = len(item.tags.intersection(profile.sound)) / len(profile.sound)
        if profile.group:
            row[2] = item.group_fit[profile.group]
        if profile.budget_eur is not None:
            row[3] = budget_fit(item.price_eur, profile.budget_eur)
        if profile.energy:
            row[4] = abs(item.energy - ENERGY_TARGET[profile.energy]) / 4.0
        if item.popularity is not None:
            row[5] = item.popularity
    return rows


def budget_fit(price_eur: float, budget_eur: int) -> float:
    """1 within budget, falling linearly to 0 at 50 % over it."""
    if price_eur <= budget_eur:
        return 1.0
    if budget_eur <= 0:
        return 0.0
    return max(0.0, 1.0 - OVER_BUDGET_SLOPE * (price_eur / budget_eur - 1.0))
