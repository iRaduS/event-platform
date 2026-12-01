"""The live catalog: the trained items plus those added through POST /items."""

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, replace
from threading import Lock

import numpy as np

from reco.items import Item


@dataclass(frozen=True)
class Snapshot:
    items: tuple[Item, ...]
    vectors: np.ndarray  # one unit-length row per item
    position: Mapping[str, int]

    @classmethod
    def of(cls, items: Sequence[Item], vectors: np.ndarray) -> "Snapshot":
        return cls(tuple(items), vectors, {item.id: index for index, item in enumerate(items)})

    def positions(self, ids: Iterable[str]) -> list[int]:
        """Positions of the known ids; unknown ones are skipped, since the API's catalog can be newer."""
        return [self.position[item_id] for item_id in ids if item_id in self.position]


class CatalogStore:
    """Readers take the current snapshot without a lock; a writer builds a new snapshot and swaps it in."""

    def __init__(self, items: Sequence[Item], vectors: np.ndarray) -> None:
        self._snapshot = Snapshot.of(items, vectors)
        self._lock = Lock()

    @property
    def snapshot(self) -> Snapshot:
        return self._snapshot

    def upsert(self, item: Item, vector: np.ndarray) -> bool:
        """Adds the item, or replaces the one with its id while keeping that one's click history.
        True when the item is new."""
        with self._lock:
            current = self._snapshot
            at = current.position.get(item.id)
            if at is None:
                self._snapshot = Snapshot.of([*current.items, item], np.vstack([current.vectors, vector]))
                return True
            items = list(current.items)
            items[at] = replace(item, popularity=items[at].popularity)
            vectors = current.vectors.copy()
            vectors[at] = vector
            self._snapshot = Snapshot.of(items, vectors)
            return False
