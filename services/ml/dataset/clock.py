"""Local Bucharest timestamps, computed without a tz database so the slim Docker image needs no tzdata."""

from datetime import date, timedelta


def _last_sunday(year: int, month: int) -> date:
    first_of_next = date(year + month // 12, month % 12 + 1, 1)
    last_day = first_of_next - timedelta(days=1)
    return last_day - timedelta(days=(last_day.weekday() + 1) % 7)


def utc_offset(day: date) -> str:
    """EU rule: summer time (UTC+3) from the last Sunday of March to the last Sunday of October."""
    summer = _last_sunday(day.year, 3) <= day < _last_sunday(day.year, 10)
    return "+03:00" if summer else "+02:00"


def local_iso(day: date, hhmm: str) -> str:
    return f"{day.isoformat()}T{hhmm}:00{utc_offset(day)}"
