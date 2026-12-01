"""Checks for personas.json, sessions.jsonl and the two weather files."""

from collections import Counter
from datetime import date, timedelta
from typing import Any

from dataset import schema

SESSIONS, IMPRESSIONS = 5000, 12
# S4 needs these favourites to be learnable; a regression here would fail its tests much later.
EXPECTED_FAVOURITES = {"gasca-cluj": "galaxia-2027", "rocker": "rock-days-2027"}
RULE_IDS = ["uv-high", "heat", "wind-strong", "night-cool", "sea-swim"]
SEVERITIES = {"info", "warning", "danger"}
OPERATORS = {">=", "<=", ">", "<"}
TYPICAL_LABEL = "tipic, nu prognoză"

Row = dict[str, Any]


def check_personas(seed: Row, personas: list[Row]) -> list[str]:
    errors = schema.rows_errors(personas, schema.PERSONA, "personas", len(seed["personas_seed"]))
    if errors:
        return errors
    vocabulary = {tag for words in seed["vocabulary"].values() for tag in words}
    for persona, fact in zip(personas, seed["personas_seed"]):
        weights = persona["tag_preferences"]
        checks = [
            ({key: persona[key] for key in fact} == fact, "differs from the seed"),
            (all(weights.get(sound) == 1.0 for sound in fact["answers"]["sound"]), "quiz sounds must weigh 1.0"),
            (set(weights) <= vocabulary and all(0 < w <= 1 for w in weights.values()), "tag_preferences"),
        ]
        errors += [f"personas[{persona['id']}]: {message}" for ok, message in checks if not ok]
    return errors


def check_sessions(seed: Row, events: list[Row], personas: list[Row], sessions: list[Row]) -> list[str]:
    errors = schema.rows_errors(sessions, schema.SESSION, "sessions", SESSIONS, id_key="session_id")
    if errors:
        return errors
    for session in sessions:
        where = f"sessions[{session['session_id']}]"
        errors += schema.shape_errors(session["answers"], schema.ANSWERS, f"{where}.answers")
        errors += schema.rows_errors(
            session["impressions"], schema.IMPRESSION, f"{where}.impressions", IMPRESSIONS, id_key="event_id"
        )
    if errors:
        return errors
    known = {"events": {e["id"] for e in events}, "personas": {p["id"] for p in personas}}
    for session in sessions:
        problems = _session_problems(session, seed["vocabulary"], known)
        errors += [f"sessions[{session['session_id']}]: {problem}" for problem in problems]
    return errors + _favourite_errors(sessions)


def check_weather(seed: Row, rules: list[Row], typical: Row) -> list[str]:
    errors = schema.rows_errors(rules, schema.RULE, "weather_rules", len(RULE_IDS))
    errors += schema.shape_errors(typical, schema.TYPICAL, "weather_typical")
    if errors:
        return errors
    if [rule["id"] for rule in rules] != RULE_IDS:
        errors.append(f"weather_rules: expected the rules {RULE_IDS}")
    for rule in rules:
        clauses = rule["condition"].get("all") or [{}]
        checks = [
            (all(_valid_clause(clause, typical["units"]) for clause in clauses), "condition clauses"),
            (rule["severity"] in SEVERITIES, "unknown severity"),
            (all(rule["message"].get(lang, "").strip() for lang in ("ro", "en")), "message needs ro and en"),
            (isinstance(rule["action"].get("pack"), list) and "arrival" in rule["action"], "action fields"),
        ]
        errors += [f"weather_rules[{rule['id']}]: {message}" for ok, message in checks if not ok]
    return errors + _typical_errors(seed["venue"]["season_2027"], typical)


def _session_problems(session: Row, vocabulary: dict[str, list[str]], known: dict[str, set[str]]) -> list[str]:
    answers, shown = session["answers"], session["impressions"]
    shown_ids = {imp["event_id"] for imp in shown}
    clicked = {imp["event_id"] for imp in shown if imp["clicked"]}
    sounds = answers["sound"]
    checks = [
        (session["persona_id"] in known["personas"], "unknown persona"),
        (answers["energy"] in vocabulary["energy"] and answers["group"] in vocabulary["group"], "answers"),
        (sounds and len(set(sounds)) == len(sounds) and set(sounds) <= set(vocabulary["sound"]), "sound answers"),
        (session["budget_eur"] > 0, "budget must be positive"),
        ([imp["position"] for imp in shown] == list(range(1, IMPRESSIONS + 1)), "positions must run 1..12"),
        (shown_ids <= known["events"], "impressions of unknown events"),
        (all(imp["clicked"] or not imp["saved"] for imp in shown), "saved without a click"),
        (session["purchased_event_id"] in clicked | {None}, "purchase without a click"),
    ]
    return [message for ok, message in checks if not ok]


def _favourite_errors(sessions: list[Row]) -> list[str]:
    errors = []
    for persona_id, expected in EXPECTED_FAVOURITES.items():
        bought = Counter(s["purchased_event_id"] for s in sessions if s["persona_id"] == persona_id)
        bought.pop(None, None)
        top = bought.most_common(1)[0][0] if bought else None
        if top != expected:
            errors.append(f"sessions: {persona_id} buys {top} most often, expected {expected}")
    return errors


def _valid_clause(clause: Row, units: Row) -> bool:
    return clause.get("metric") in units and clause.get("op") in OPERATORS and type(clause.get("value")) in (int, float)


def _typical_errors(season: dict[str, str], typical: Row) -> list[str]:
    first, last = date.fromisoformat(season["start"]), date.fromisoformat(season["end"])
    expected_days = [(first + timedelta(days=n)).strftime("%m-%d") for n in range((last - first).days + 1)]
    days = typical["days"]
    errors = schema.rows_errors(days, schema.TYPICAL_DAY, "weather_typical.days", len(expected_days), "month_day")
    if errors:
        return errors
    checks = [
        (typical["kind"] == "typical", "kind must be typical"),
        (typical["label"].get("ro") == TYPICAL_LABEL, f"label.ro must be „{TYPICAL_LABEL}”"),
        (set(typical["units"]) == set(schema.TYPICAL_DAY) - {"month_day"}, "units must cover every metric"),
        ([day["month_day"] for day in days] == expected_days, "days must cover the season, in order"),
    ]
    return [f"weather_typical: {message}" for ok, message in checks if not ok]
