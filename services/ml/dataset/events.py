"""events.json: the 7 seed festivals followed by the 10 recurring resort experiences."""

from datetime import date
from typing import Any

from dataset.clock import local_iso
from dataset.experiences import EXPERIENCES
from dataset.festivals import FESTIVAL_PROFILES

FESTIVAL_HOURS = ("17:00", "23:59")  # demo: the seed only gives dates


def build_events(seed: dict[str, Any]) -> list[dict[str, Any]]:
    groups = seed["vocabulary"]["group"]
    return _festivals(seed["events_2027"], groups) + _experiences(seed["venue"]["season_2027"], groups)


def _festivals(facts: list[dict[str, Any]], groups: list[str]) -> list[dict[str, Any]]:
    events = []
    for fact in facts:
        profile = FESTIVAL_PROFILES[fact["id"]]
        events.append({
            "id": fact["id"],
            "brand": fact["brand"],
            "organizer_id": fact["brand"],
            "kind": "festival",
            "name": fact["name"],
            "zone": fact["zone"],
            "start": local_iso(date.fromisoformat(fact["start"]), FESTIVAL_HOURS[0]),
            "end": local_iso(date.fromisoformat(fact["end"]), FESTIVAL_HOURS[1]),
            "tags": [*fact["genres"], *profile.extra_tags],
            "energy": profile.energy,
            "group_fit": dict(zip(groups, profile.group_fit, strict=True)),
            "daytime": "night",
            "min_age": fact.get("min_age"),
            "description": profile.description,
            "announced_artists": list(fact["announced_artists"]),
            "demo": False,
        })
    return events


def _experiences(season: dict[str, str], groups: list[str]) -> list[dict[str, Any]]:
    first, last = date.fromisoformat(season["start"]), date.fromisoformat(season["end"])
    return [
        {
            "id": item.id,
            "brand": "nibiru",
            "organizer_id": "nibiru",
            "kind": "experience",
            "name": item.name,
            "zone": item.zone,
            "start": local_iso(first, item.hours[0]),
            "end": local_iso(last, item.hours[1]),
            "tags": list(item.tags),
            "energy": item.energy,
            "group_fit": dict(zip(groups, item.group_fit, strict=True)),
            "daytime": item.daytime,
            "min_age": item.min_age,
            "description": item.description,
            "announced_artists": [],
            "demo": True,
        }
        for item in EXPERIENCES
    ]
