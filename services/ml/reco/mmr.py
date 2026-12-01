"""Maximal marginal relevance: give up a little relevance for items unlike the ones already picked."""

import numpy as np


def mmr(relevance: np.ndarray, vectors: np.ndarray, k: int, trade_off: float) -> list[int]:
    """Indices of up to k items, best first. trade_off 1 ranks by relevance alone; similarity is the cosine
    of the unit-length item vectors. The first pick is always the most relevant item."""
    peak = float(relevance.max(initial=0.0))
    scaled = relevance / peak if peak > 0 else relevance
    similarity = vectors @ vectors.T
    redundancy = np.zeros(len(relevance))  # highest similarity to any item picked so far
    available = np.ones(len(relevance), dtype=bool)
    picked: list[int] = []
    while len(picked) < min(k, len(relevance)):
        gain = np.where(available, trade_off * scaled - (1 - trade_off) * redundancy, -np.inf)
        best = int(np.argmax(gain))
        picked.append(best)
        available[best] = False
        redundancy = np.maximum(redundancy, similarity[best])
    return picked
