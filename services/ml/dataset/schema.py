"""Field-by-field shapes of the generated records, used by validate.py."""

from collections import Counter
from typing import Any

Shape = dict[str, type | tuple[type, ...]]
OPTIONAL_STR = (str, type(None))
OPTIONAL_INT = (int, type(None))

EVENT: Shape = {
    "id": str, "brand": str, "organizer_id": str, "kind": str, "name": str, "zone": str, "start": str,
    "end": str, "tags": list, "energy": int, "group_fit": dict, "daytime": str, "min_age": OPTIONAL_INT,
    "description": str, "announced_artists": list, "demo": bool,
}
TIER: Shape = {
    "id": str, "event_id": str, "name": str, "price_cents": int, "fee_cents": int, "capacity": int,
    "price_rises_at": OPTIONAL_STR, "next_price_cents": OPTIONAL_INT, "demo": bool,
}
POST: Shape = {
    "id": str, "event_id": str, "kind": str, "caption": str, "hashtags": list, "tags": list, "energy": int,
    "engagement": float, "synthetic": bool,
}
PERSONA: Shape = {"id": str, "label": str, "answers": dict, "budget_eur": int, "tag_preferences": dict}
ANSWERS: Shape = {"energy": str, "group": str, "sound": list}
SESSION: Shape = {
    "session_id": str, "persona_id": str, "answers": dict, "budget_eur": int, "impressions": list,
    "purchased_event_id": OPTIONAL_STR,
}
IMPRESSION: Shape = {"event_id": str, "position": int, "clicked": bool, "saved": bool}
RULE: Shape = {"id": str, "condition": dict, "severity": str, "message": dict, "action": dict}
TYPICAL: Shape = {"kind": str, "label": dict, "location": dict, "source": str, "units": dict, "days": list}
TYPICAL_DAY: Shape = {
    "month_day": str, "temperature_2m_max": float, "temperature_2m_min": float, "apparent_temperature_max": float,
    "uv_index_max": float, "wind_speed_10m_max": float, "wave_height_max": float, "sea_surface_temperature": float,
    "precipitation_probability_max": int,
}


def rows_errors(rows: Any, shape: Shape, name: str, count: int | None = None, id_key: str = "id") -> list[str]:
    """Row count, shape of every row, then unique ids."""
    if not isinstance(rows, list):
        return [f"{name}: expected a list"]
    errors = [] if count is None or len(rows) == count else [f"{name}: {len(rows)} rows, expected {count}"]
    errors += [error for index, row in enumerate(rows) for error in shape_errors(row, shape, f"{name}[{index}]")]
    if not errors:
        repeated = [key for key, seen in Counter(row[id_key] for row in rows).items() if seen > 1]
        errors += [f"{name}: duplicate {id_key} {key}" for key in sorted(repeated)]
    return errors


def shape_errors(record: Any, shape: Shape, where: str) -> list[str]:
    """Missing, unexpected and mistyped fields; an empty list means the record fits."""
    if not isinstance(record, dict):
        return [f"{where}: expected an object, got {type(record).__name__}"]
    errors = [f"{where}: missing field {key}" for key in sorted(shape.keys() - record.keys())]
    errors += [f"{where}: unexpected field {key}" for key in sorted(record.keys() - shape.keys())]
    for key, expected in shape.items():
        if key in record and not _has_type(record[key], expected):
            errors.append(f"{where}.{key}: wrong type {type(record[key]).__name__}")
    return errors


def _has_type(value: Any, expected: type | tuple[type, ...]) -> bool:
    # Exact match: bool is a subclass of int, and a flag must never pass for a number.
    return type(value) in (expected if isinstance(expected, tuple) else (expected,))
