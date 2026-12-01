"""Weather penalty, applied after the model: a UV or heat alert on the event's dates lowers the score of items
open in the hot hours, for families only.

The rules and thresholds come from weather_rules.json; the days from weather_typical.json, the typical climate,
never a forecast. An alert counts when it fires on at least half of the days looked at.
"""

import operator
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from math import prod
from pathlib import Path
from typing import Any

from dataset.files import load_json
from reco.items import Item


@dataclass(frozen=True)
class Exposure:
    hours: tuple[time, time]  # the part of the day the alert is about
    factor: float  # score multiplier when the item is open then


# The rules' own advice sets the hours: shade between 12:00 and 16:00 for UV, arrive after 18:00 in a heat.
FAMILY_EXPOSURE = {
    "uv-high": Exposure((time(12), time(16)), 0.8),
    "heat": Exposure((time(12), time(18)), 0.6),
}
OPERATORS: Mapping[str, Callable[[float, float], bool]] = {
    ">=": operator.ge, ">": operator.gt, "<=": operator.le, "<": operator.lt,
}


@dataclass(frozen=True)
class Penalty:
    factor: float
    rules: tuple[str, ...]  # ids of the alerts behind it, for the weather reason


NO_PENALTY = Penalty(1.0, ())


class WeatherPenalty:
    def __init__(self, rules: Sequence[dict[str, Any]], typical_days: Sequence[dict[str, Any]]) -> None:
        self._rules = [rule for rule in rules if rule["id"] in FAMILY_EXPOSURE]
        self._days = {day["month_day"]: day for day in typical_days}
        # Alerts depend only on the dates and hours, and season-long items span 74 days: worth remembering.
        self._alerts: dict[tuple[datetime, datetime, date | None], tuple[str, ...]] = {}

    @classmethod
    def from_data(cls, data_dir: Path) -> "WeatherPenalty":
        typical = load_json(data_dir / "weather_typical.json")
        return cls(load_json(data_dir / "weather_rules.json"), typical["days"])

    def for_item(self, item: Item, group: str | None, on: date | None) -> Penalty:
        if group != "familie":
            return NO_PENALTY
        first, last = item.start.date(), item.end.date()
        key = (item.start, item.end, on if on and first <= on <= last else None)
        if key not in self._alerts:
            self._alerts[key] = self._exposed_alerts(item, key[2])
        rules = self._alerts[key]
        return Penalty(prod(FAMILY_EXPOSURE[rule].factor for rule in rules), rules) if rules else NO_PENALTY

    def _exposed_alerts(self, item: Item, on: date | None) -> tuple[str, ...]:
        days = self._typical_days(item, on)
        return tuple(
            rule["id"]
            for rule in self._rules
            if days and _open_during(item, FAMILY_EXPOSURE[rule["id"]].hours)
            and 2 * sum(_fires(rule, day) for day in days) >= len(days)
        )

    def _typical_days(self, item: Item, on: date | None) -> list[dict[str, Any]]:
        """The given day, otherwise every day the item runs; days outside the typical season are skipped."""
        first, last = item.start.date(), item.end.date()
        dates = [on] if on else [first + timedelta(days=n) for n in range((last - first).days + 1)]
        keys = (day.strftime("%m-%d") for day in dates)
        return [self._days[key] for key in keys if key in self._days]


def _open_during(item: Item, hours: tuple[time, time]) -> bool:
    opens, closes = item.start.time(), item.end.time()
    if closes <= opens:  # runs past midnight
        closes = time.max
    return opens < hours[1] and closes > hours[0]


def _fires(rule: dict[str, Any], day: Mapping[str, Any]) -> bool:
    return all(OPERATORS[test["op"]](day[test["metric"]], test["value"]) for test in rule["condition"]["all"])
