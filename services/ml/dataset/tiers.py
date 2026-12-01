"""tiers.json: price ladders in EUR cents. Only Galaxia's General Access total is real (the seed's public price)."""

import math
import re
from datetime import date
from decimal import Decimal
from fractions import Fraction
from typing import Any

from dataset.clock import local_iso
from dataset.price_tables import (
    BEACH_PLEASE_SHAPE,
    EXPERIENCE_TIERS,
    FEE_PER_MILLE,
    NIBIRU_LADDER,
    PRICING,
    RISE_PERCENT,
    SECOND_RISE,
    SOLD_OUT_DEMO_CAPACITY,
    SOLD_OUT_DEMO_TIER,
    Pricing,
    Step,
)


def build_tiers(seed: dict[str, Any], events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    facts = {fact["id"]: fact for fact in seed["events_2027"]}
    tiers: list[dict[str, Any]] = []
    for event in events:
        if event["kind"] == "festival":
            tiers += _festival_tiers(event, facts[event["id"]])
        else:
            tiers.append(_experience_tier(event))
    return tiers


def entry_price_eur(tiers: list[dict[str, Any]]) -> dict[str, float]:
    """Cheapest total (price plus fee) per event, in EUR."""
    cheapest: dict[str, int] = {}
    for tier in tiers:
        total = tier["price_cents"] + tier["fee_cents"]
        cheapest[tier["event_id"]] = min(total, cheapest.get(tier["event_id"], total))
    return {event_id: cents / 100 for event_id, cents in cheapest.items()}


def fee_for(price_cents: int) -> int:
    return _round_to(Fraction(price_cents * FEE_PER_MILLE, 1000), 25)


def _festival_tiers(event: dict[str, Any], fact: dict[str, Any]) -> list[dict[str, Any]]:
    pricing = PRICING[event["id"]]
    days = (date.fromisoformat(fact["end"]) - date.fromisoformat(fact["start"])).days + 1
    anchored_total = _anchored_total(fact)
    entry_price, entry_fee = _entry_price_and_fee(event["id"], pricing, anchored_total)
    tiers = []
    for rank, step in enumerate(_ladder(fact)):
        tier_id = f"{event['id']}-{_slug(step.name)}"
        price = entry_price if rank == 0 else _percent_of(entry_price, step.price_percent)
        capacity = max(50, _round_to(Fraction(pricing.entry_capacity * step.capacity_per_mille, 1000), 50))
        rises_on = None if step.rise is None else pricing.first_rise + step.rise * SECOND_RISE
        tiers.append({
            "id": tier_id,
            "event_id": event["id"],
            "name": f"{step.name} · {days} zile",
            "price_cents": price,
            "fee_cents": entry_fee if rank == 0 else fee_for(price),
            "capacity": SOLD_OUT_DEMO_CAPACITY if tier_id == SOLD_OUT_DEMO_TIER else capacity,
            "price_rises_at": None if rises_on is None else local_iso(rises_on, "23:59"),
            "next_price_cents": None if rises_on is None else _percent_of(price, 100 + RISE_PERCENT),
            "demo": rank > 0 or anchored_total is None,
        })
    return tiers


def _entry_price_and_fee(event_id: str, pricing: Pricing, anchored_total: int | None) -> tuple[int, int]:
    """The entry tier's price and fee; an anchored total is split so that the fee still follows the fee rule."""
    if anchored_total is not None:
        fee = _round_to(Fraction(anchored_total * FEE_PER_MILLE, 1000 + FEE_PER_MILLE), 25)
        return anchored_total - fee, fee
    if pricing.entry_price_cents is None:
        raise ValueError(f"{event_id}: no entry price and no public price to anchor it to")
    return pricing.entry_price_cents, fee_for(pricing.entry_price_cents)


def _experience_tier(event: dict[str, Any]) -> dict[str, Any]:
    name, price, capacity = EXPERIENCE_TIERS[event["id"]]
    return {
        "id": f"{event['id']}-entry",
        "event_id": event["id"],
        "name": name,
        "price_cents": price,
        "fee_cents": fee_for(price),
        "capacity": capacity,
        "price_rises_at": None,
        "next_price_cents": None,
        "demo": True,
    }


def _ladder(fact: dict[str, Any]) -> tuple[Step, ...]:
    if "ticket_types" not in fact:
        return NIBIRU_LADDER
    return tuple(Step(name, *shape) for name, shape in zip(fact["ticket_types"], BEACH_PLEASE_SHAPE, strict=True))


def _anchored_total(fact: dict[str, Any]) -> int | None:
    full_eur = fact.get("public_price", {}).get("full_eur")
    return None if full_eur is None else int(Decimal(str(full_eur)) * 100)


def _percent_of(price_cents: int, percent: int) -> int:
    """A demo price derived from another one, rounded to whole euros."""
    return _round_to(Fraction(price_cents * percent, 100), 100)


def _round_to(amount: Fraction, step: int) -> int:
    return math.floor(amount / step + Fraction(1, 2)) * step


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
