"""Checks for events.json and tiers.json against the seed."""

import re
from collections import Counter
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from dataset import schema
from dataset.experiences import DEMO_ZONES

KINDS = {"festival": 7, "experience": 10}
TIERS_PER_FESTIVAL, TIERS_PER_EXPERIENCE = 4, 1
BRANDS = {"nibiru", "beach-please"}
DAYTIMES = {"morning", "day", "sunset", "evening", "night"}
MAX_HOLD = 6  # tickets per hold (PLAN.md S6): the sold-out demo needs a tier this small
KEBAB = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")

Row = dict[str, Any]


def check_events(seed: Row, events: list[Row]) -> list[str]:
    errors = schema.rows_errors(events, schema.EVENT, "events", sum(KINDS.values()))
    if errors:
        return errors
    facts = {fact["id"]: fact for fact in seed["events_2027"]}
    if [event["id"] for event in events if event["kind"] == "festival"] != list(facts):
        errors.append("events: the festivals must be the seed's 2027 events, in seed order")
    if Counter(event["kind"] for event in events) != KINDS:
        errors.append(f"events: expected {KINDS}")
    vocabulary = seed["vocabulary"]
    tags = {tag for words in vocabulary.values() for tag in words} | {g for f in facts.values() for g in f["genres"]}
    zones = {zone["id"] for zone in seed["venue"]["zones"]} | set(DEMO_ZONES)
    for event in events:
        start, end = _moment(event["start"]), _moment(event["end"])
        checks = [
            (KEBAB.fullmatch(event["id"]), "id is not kebab-case"),
            (event["brand"] in BRANDS and event["organizer_id"] == event["brand"], "brand and organizer_id"),
            (event["demo"] == (event["kind"] == "experience"), "only experiences are demo"),
            (1 <= event["energy"] <= 5, "energy outside 1..5"),
            (set(event["group_fit"]) == set(vocabulary["group"]), "group_fit keys"),
            (all(0 <= fit <= 1 for fit in event["group_fit"].values()), "group_fit outside 0..1"),
            (event["tags"] and set(event["tags"]) <= tags, "tags outside the seed vocabulary and genres"),
            (len(set(event["tags"])) == len(event["tags"]), "repeated tags"),
            (event["daytime"] in DAYTIMES, "unknown daytime"),
            (event["zone"] in zones, "unknown zone"),
            (start and end and start < end, "start must be a timestamp before end"),
            (event["description"].strip(), "empty description"),
            (event["id"] in facts or not event["announced_artists"], "only seed festivals announce artists"),
        ]
        if event["id"] in facts:
            checks += _seed_checks(event, facts[event["id"]])
        errors += [f"events[{event['id']}]: {message}" for ok, message in checks if not ok]
    return errors


def check_tiers(seed: Row, events: list[Row], tiers: list[Row]) -> list[str]:
    facts = {fact["id"]: fact for fact in seed["events_2027"]}
    expected = {event["id"]: _tier_count(facts.get(event["id"])) for event in events}
    errors = schema.rows_errors(tiers, schema.TIER, "tiers", sum(expected.values()))
    if errors:
        return errors
    per_event = Counter(tier["event_id"] for tier in tiers)
    errors += [f"tiers: {event_id} has {per_event[event_id]}, expected {n}" for event_id, n in expected.items()
               if per_event[event_id] != n]
    starts = {event["id"]: _moment(event["start"]) for event in events}
    as_of = date.fromisoformat(seed["_meta"]["as_of"])
    for tier in tiers:
        start = starts.get(tier["event_id"])
        rises = _moment(tier["price_rises_at"]) if tier["price_rises_at"] else None
        checks = [
            (start, "unknown event"),
            (tier["price_cents"] > 0 and 0 < tier["fee_cents"] < tier["price_cents"], "price and fee"),
            (tier["capacity"] > 0, "capacity must be positive"),
            ((tier["price_rises_at"] is None) == (tier["next_price_cents"] is None), "rise date and next price"),
        ]
        if tier["price_rises_at"]:
            checks += [
                (rises and start and as_of < rises.date() < start.date(), "rise date after as_of, before the event"),
                (tier["next_price_cents"] > tier["price_cents"], "the next price must be higher"),
            ]
        errors += [f"tiers[{tier['id']}]: {message}" for ok, message in checks if not ok]
    errors += _ticket_type_errors(facts, tiers)
    return errors + _anchor_errors(facts["galaxia-2027"], tiers) + _sold_out_errors(tiers)


def _seed_checks(event: Row, fact: Row) -> list[tuple[Any, str]]:
    same = all(event[key] == fact[key] for key in ("name", "brand", "zone", "announced_artists"))
    return [
        (same, "name, brand, zone or announced_artists differ from the seed"),
        (event["start"][:10] == fact["start"] and event["end"][:10] == fact["end"], "dates differ from the seed"),
        (event["min_age"] == fact.get("min_age"), "min_age differs from the seed"),
        (event["tags"][: len(fact["genres"])] == fact["genres"], "tags must start with the seed genres"),
    ]


def _tier_count(fact: Row | None) -> int:
    if fact is None:
        return TIERS_PER_EXPERIENCE
    return len(fact.get("ticket_types", [])) or TIERS_PER_FESTIVAL


def _ticket_type_errors(facts: dict[str, Row], tiers: list[Row]) -> list[str]:
    """A festival with ticket types in the seed (Beach, Please!) sells exactly those, in seed order."""
    errors = []
    for event_id, fact in facts.items():
        names = [tier["name"].split(" · ")[0] for tier in tiers if tier["event_id"] == event_id]
        if "ticket_types" in fact and names != fact["ticket_types"]:
            errors.append(f"tiers: {event_id} must sell the seed's ticket types, in seed order")
    return errors


def _anchor_errors(galaxia: Row, tiers: list[Row]) -> list[str]:
    real = [tier for tier in tiers if not tier["demo"]]
    anchored_total = int(Decimal(str(galaxia["public_price"]["full_eur"])) * 100)
    if len(real) == 1 and real[0]["event_id"] == galaxia["id"]:
        if real[0]["price_cents"] + real[0]["fee_cents"] == anchored_total:
            return []
    return [f"tiers: exactly one non-demo tier, Galaxia's entry tier, must total {anchored_total} cents"]


def _sold_out_errors(tiers: list[Row]) -> list[str]:
    if any(tier["capacity"] <= MAX_HOLD for tier in tiers):
        return []
    return [f"tiers: no tier has capacity <= {MAX_HOLD}, so no demo can show 'sold out' in one hold"]


def _moment(text: str) -> datetime | None:
    try:
        return datetime.fromisoformat(text)
    except ValueError:
        return None
