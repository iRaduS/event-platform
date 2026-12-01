"""weather_rules.json: thresholds that turn a day's weather into a plan (PLAN.md S2, used by S10a).

Metrics use Open-Meteo's daily variable names, so the same rules read a forecast or weather_typical.json.
"""

from typing import Any


def _when(*clauses: tuple[str, str, float]) -> dict[str, Any]:
    return {"all": [{"metric": metric, "op": op, "value": value} for metric, op, value in clauses]}


def _item(item_id: str, ro: str, en: str) -> dict[str, Any]:
    return {"id": item_id, "label": {"ro": ro, "en": en}}


WEATHER_RULES: list[dict[str, Any]] = [
    {
        "id": "uv-high",
        "condition": _when(("uv_index_max", ">=", 6)),
        "severity": "warning",
        "message": {
            "ro": "UV ridicat. Pune cremă cu SPF 50 și stai la umbră între 12:00 și 16:00.",
            "en": "High UV. Wear SPF 50 sunscreen and stay in the shade between 12:00 and 16:00.",
        },
        "action": {
            "pack": [
                _item("sunscreen", "Cremă cu SPF 50", "SPF 50 sunscreen"),
                _item("hat", "Pălărie sau șapcă", "Hat or cap"),
                _item("sunglasses", "Ochelari de soare", "Sunglasses"),
            ],
            "arrival": None,
        },
    },
    {
        "id": "heat",
        "condition": _when(("apparent_temperature_max", ">=", 32)),
        "severity": "danger",
        "message": {
            "ro": "Se simte ca peste 32 °C. Bea apă des și vino după 18:00, când se răcorește.",
            "en": "It feels like over 32 °C. Drink water often and arrive after 18:00, when it cools down.",
        },
        "action": {
            "pack": [_item("water", "Sticlă de apă reutilizabilă", "Refillable water bottle")],
            "arrival": {"after": "18:00"},
        },
    },
    {
        "id": "wind-strong",
        "condition": _when(("wind_speed_10m_max", ">=", 40)),
        "severity": "warning",
        "message": {
            "ro": "Vânt puternic, peste 40 km/h. Ia o geacă de vânt și prinde bine tot ce poate zbura.",
            "en": "Strong wind, over 40 km/h. Bring a windbreaker and secure anything that can fly away.",
        },
        "action": {"pack": [_item("windbreaker", "Geacă de vânt", "Windbreaker")], "arrival": None},
    },
    {
        "id": "night-cool",
        "condition": _when(("temperature_2m_min", "<", 18)),
        "severity": "info",
        "message": {
            "ro": "Noaptea coboară sub 18 °C. Ia o geacă pentru după concert.",
            "en": "The night drops below 18 °C. Bring a jacket for after the show.",
        },
        "action": {"pack": [_item("jacket", "Geacă subțire", "Light jacket")], "arrival": None},
    },
    {
        "id": "sea-swim",
        "condition": _when(("sea_surface_temperature", ">=", 23), ("wave_height_max", "<=", 0.5)),
        "severity": "info",
        "message": {
            "ro": "Marea e caldă și liniștită. Ia costumul de baie pentru o baie înainte de festival.",
            "en": "The sea is warm and calm. Pack a swimsuit for a swim before the festival.",
        },
        "action": {
            "pack": [_item("swimsuit", "Costum de baie", "Swimsuit"), _item("towel", "Prosop", "Towel")],
            "arrival": None,
        },
    },
]
