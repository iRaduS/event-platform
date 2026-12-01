"""weather_typical.json: one typical day per date of the 2027 season, labelled "tipic, nu prognoză".

Air and sea temperatures and the rain chance come from the seed's typical_summer_modelled. They follow an annual
cosine re-centred so that the season mean equals the seed value. UV, wind, waves and the apparent temperature are
not in the seed: they are modelled here and the dataset card says so.
"""

import math
from datetime import date, timedelta
from typing import Any

YEAR_DAYS = 365.25
AIR_PEAK_DAY, SEA_PEAK_DAY, SOLSTICE_DAY = 205, 220, 172  # day of year; the sea lags the air
HALF_RANGE_C = {"max": 11.5, "min": 9.5, "sea": 10.0}  # annual half-range around the mean
HUMIDITY_BONUS_C = 2.0  # coastal humidity: "feels like" sits about 2 °C above the air maximum
UV_MEAN, UV_SWING = 4.5, 4.0
WIND_KMH, WIND_SWING_KMH = 18.0, 12.0  # calmest at the air peak, windier towards September
WAVE_M, WAVE_SWING_M = 0.35, 0.6
LABEL = {"ro": "tipic, nu prognoză", "en": "typical, not a forecast"}
UNITS = {
    "temperature_2m_max": "°C",
    "temperature_2m_min": "°C",
    "apparent_temperature_max": "°C",
    "uv_index_max": "index",
    "wind_speed_10m_max": "km/h",
    "wave_height_max": "m",
    "sea_surface_temperature": "°C",
    "precipitation_probability_max": "%",
}


def build_typical(seed: dict[str, Any]) -> dict[str, Any]:
    venue, typical = seed["venue"], seed["weather"]["typical_summer_modelled"]
    first, last = (date.fromisoformat(venue["season_2027"][key]) for key in ("start", "end"))
    days = [first + timedelta(days=n) for n in range((last - first).days + 1)]
    air = _centred([_seasonal(day, AIR_PEAK_DAY) for day in days])
    sea = _centred([_seasonal(day, SEA_PEAK_DAY) for day in days])
    rain = round(100 * typical["rainy_days_per_month"] / 30)
    rows = []
    for day, air_shift, sea_shift in zip(days, air, sea, strict=True):
        calm = 1.0 - _seasonal(day, AIR_PEAK_DAY)
        high = typical["max_c"] + HALF_RANGE_C["max"] * air_shift
        rows.append({
            "month_day": day.strftime("%m-%d"),
            "temperature_2m_max": round(high, 1),
            "temperature_2m_min": round(typical["min_c"] + HALF_RANGE_C["min"] * air_shift, 1),
            "apparent_temperature_max": round(high + HUMIDITY_BONUS_C, 1),
            "uv_index_max": round(UV_MEAN + UV_SWING * _seasonal(day, SOLSTICE_DAY), 1),
            "wind_speed_10m_max": round(WIND_KMH + WIND_SWING_KMH * calm, 1),
            "wave_height_max": round(WAVE_M + WAVE_SWING_M * calm, 2),
            "sea_surface_temperature": round(typical["sea_c"] + HALF_RANGE_C["sea"] * sea_shift, 1),
            "precipitation_probability_max": rain,
        })
    return {
        "kind": "typical",
        "label": LABEL,
        "location": {key: venue[key] for key in ("lat", "lon", "timezone")},
        "source": (
            f"seed weather.typical_summer_modelled ({typical['source']}): max {typical['max_c']} °C, "
            f"min {typical['min_c']} °C, sea {typical['sea_c']} °C, {typical['rainy_days_per_month']} rainy days "
            "per month. UV, wind, waves and apparent temperature are modelled, not measured."
        ),
        "units": UNITS,
        "days": rows,
    }


def _seasonal(day: date, peak_day: int) -> float:
    return math.cos(2 * math.pi * (day.timetuple().tm_yday - peak_day) / YEAR_DAYS)


def _centred(values: list[float]) -> list[float]:
    mean = sum(values) / len(values)
    return [value - mean for value in values]
