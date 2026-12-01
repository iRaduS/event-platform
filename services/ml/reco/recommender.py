"""POST /recommend end to end (features, ranker, weather penalty, MMR, reasons) and POST /items."""

from pathlib import Path
from typing import Any, get_args

import numpy as np

from features import Profile, feature_matrix, item_text, user_vector
from reco import artifacts, labels
from reco.catalog import CatalogStore, Snapshot
from reco.items import Item
from reco.mmr import mmr
from reco.ranker import score
from reco.reasons import explain
from reco.schemas import (
    CatalogItem,
    Locale,
    QuizAnswers,
    RecoContext,
    RecoItem,
    RecoRequest,
    RecoResponse,
    Sound,
)
from reco.weather import WeatherPenalty

MMR_TRADE_OFF = 0.75
LIKED_SIMILARITY = 0.5  # cosine above which an item reads as "like <liked item>"


class Recommender:
    def __init__(self, trained: artifacts.Artifacts, weather: WeatherPenalty) -> None:
        self._space = trained.space
        self._ranker = trained.ranker
        self._catalog = CatalogStore(trained.items, trained.vectors)
        self._weather = weather
        sounds = list(get_args(Sound))
        self._tag_vectors = dict(zip(sounds, self._space.embed(sounds), strict=True))
        self.model_card: dict[str, Any] = trained.metrics

    @classmethod
    def load(cls, artifacts_dir: Path, data_dir: Path) -> "Recommender":
        recommender = cls(artifacts.load(artifacts_dir), WeatherPenalty.from_data(data_dir))
        # The first ranking pays numpy's and scikit-learn's lazy setup; pay it here, not on a user's request.
        recommender.recommend(
            RecoRequest(answers=QuizAnswers(sound=["latino"]), liked=[], disliked=[], context=RecoContext(), k=1)
        )
        return recommender

    def recommend(self, request: RecoRequest) -> RecoResponse:
        catalog = self._catalog.snapshot
        answers = request.answers
        profile = Profile(answers.energy, answers.group, tuple(dict.fromkeys(answers.sound)), request.budget_eur)
        liked = catalog.positions(request.liked)
        user = user_vector(
            [self._tag_vectors[sound] for sound in profile.sound],
            list(catalog.vectors[liked]),
            list(catalog.vectors[catalog.positions(request.disliked)]),
        )
        scores = score(self._ranker, feature_matrix(profile, user, catalog.items, catalog.vectors))
        penalties = [self._weather.for_item(item, profile.group, request.context.date) for item in catalog.items]
        relevance = scores.probability * np.array([penalty.factor for penalty in penalties])

        hidden = {*request.disliked, request.context.event_id}
        candidates = np.array([i for i, item in enumerate(catalog.items) if item.id not in hidden], dtype=int)
        picked = candidates[mmr(relevance[candidates], catalog.vectors[candidates], request.k, MMR_TRADE_OFF)]

        def explained(index: int) -> RecoItem:
            item = catalog.items[index]
            liked_label = _liked_label(catalog, index, liked, request.locale)
            reasons = explain(scores.contributions[index], item, profile, liked_label, penalties[index], request.locale)
            return RecoItem(event_id=item.id, score=round(float(relevance[index]), 4), reasons=reasons)

        return RecoResponse(items=[explained(int(index)) for index in picked])

    def save_item(self, body: CatalogItem) -> bool:
        """Embeds the item with the trained text space; no retraining. True when the item is new."""
        item = Item(
            id=body.id,
            name=body.name,
            tags=frozenset(body.tags),
            energy=body.energy,
            group_fit=body.group_fit.model_dump(),
            price_eur=body.price_total_cents / 100,
            start=body.start,
            end=body.end,
        )
        vector = self._space.embed([item_text(body.name, body.description, body.tags)])[0]
        return self._catalog.upsert(item, vector)


def _liked_label(catalog: Snapshot, index: int, liked: list[int], locale: Locale) -> str | None:
    if index in liked:
        return labels.LIKED[locale]
    if not liked:
        return None
    similarity = catalog.vectors[liked] @ catalog.vectors[index]
    closest = int(np.argmax(similarity))
    if similarity[closest] < LIKED_SIMILARITY:
        return None
    return labels.similar_to(catalog.items[liked[closest]].name, locale)
