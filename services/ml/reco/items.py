"""Catalog items as the ranker sees them, and their JSON form in artifacts/catalog.json."""

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime
from typing import Any


@dataclass(frozen=True)
class Item:
    id: str
    name: str
    tags: frozenset[str]
    energy: int  # 1-5
    group_fit: Mapping[str, float]  # solo, cuplu, prieteni, familie -> 0..1
    price_eur: float  # cheapest total, fee included
    start: datetime  # local time, with its UTC offset
    end: datetime
    popularity: float | None = None  # click rate in the training sessions; None for items added at runtime


def item_to_json(item: Item) -> dict[str, Any]:
    return {
        "id": item.id,
        "name": item.name,
        "tags": sorted(item.tags),
        "energy": item.energy,
        "group_fit": dict(item.group_fit),
        "price_eur": item.price_eur,
        "start": item.start.isoformat(),
        "end": item.end.isoformat(),
        "popularity": item.popularity,
    }


def item_from_json(record: Mapping[str, Any]) -> Item:
    return Item(
        id=record["id"],
        name=record["name"],
        tags=frozenset(record["tags"]),
        energy=record["energy"],
        group_fit=record["group_fit"],
        price_eur=record["price_eur"],
        start=datetime.fromisoformat(record["start"]),
        end=datetime.fromisoformat(record["end"]),
        popularity=record["popularity"],
    )
