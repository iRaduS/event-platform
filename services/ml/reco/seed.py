"""Training inputs read from data/generated/: catalog items with their texts, posts, sessions and personas."""

from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any

from dataset.files import load_json, load_jsonl
from dataset.tiers import entry_price_eur
from features import item_text
from reco.items import Item


@dataclass(frozen=True)
class SeedData:
    items: list[Item]
    texts: list[str]  # per item: name, description, tags and the captions of its posts
    posts: list[str]  # every post on its own, so the text space learns from more than 17 documents
    sessions: list[dict[str, Any]]
    personas: list[dict[str, Any]]


def load_seed_data(data_dir: Path) -> SeedData:
    events = load_json(data_dir / "events.json")
    posts = load_json(data_dir / "posts.json")
    prices = entry_price_eur(load_json(data_dir / "tiers.json"))
    captions: defaultdict[str, list[str]] = defaultdict(list)
    for post in posts:
        captions[post["event_id"]].append(post["caption"])
    return SeedData(
        items=[_item(event, prices[event["id"]]) for event in events],
        texts=[item_text(e["name"], e["description"], e["tags"], captions[e["id"]]) for e in events],
        posts=[" ".join([post["caption"], *post["tags"]]) for post in posts],
        sessions=load_jsonl(data_dir / "sessions.jsonl"),
        personas=load_json(data_dir / "personas.json"),
    )


def _item(event: dict[str, Any], price_eur: float) -> Item:
    return Item(
        id=event["id"],
        name=event["name"],
        tags=frozenset(event["tags"]),
        energy=event["energy"],
        group_fit=event["group_fit"],
        price_eur=price_eur,
        start=datetime.fromisoformat(event["start"]),
        end=datetime.fromisoformat(event["end"]),
    )
