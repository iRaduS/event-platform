"""Validate data/generated/ against the seed and PLAN.md S2. Exits 1 on any failure.

Run from services/ml: python -m dataset.validate
"""

import argparse
import sys
from pathlib import Path
from typing import Any

from dataset.checks_catalog import check_events, check_tiers
from dataset.checks_content import check_artists, check_posts
from dataset.checks_simulation import check_personas, check_sessions, check_weather
from dataset.files import DEFAULT_OUT, DEFAULT_SEED, load_json, load_jsonl

JSON_FILES = ("events", "tiers", "posts", "personas", "weather_rules", "weather_typical")


def validate(seed: dict[str, Any], data_dir: Path) -> tuple[list[str], dict[str, Any]]:
    data = {name: load_json(data_dir / f"{name}.json") for name in JSON_FILES}
    data["sessions"] = load_jsonl(data_dir / "sessions.jsonl")
    errors = check_events(seed, data["events"])
    if errors:  # every other file refers to events
        return errors, data
    events = data["events"]
    errors += check_tiers(seed, events, data["tiers"])
    errors += check_posts(events, data["posts"])
    errors += check_personas(seed, data["personas"])
    errors += check_weather(seed, data["weather_rules"], data["weather_typical"])
    if not errors:
        errors += check_artists(seed, events, data["tiers"], data["posts"])
        errors += check_sessions(seed, events, data["personas"], data["sessions"])
    if not (data_dir / "DATASET_CARD.md").read_text(encoding="utf-8").strip():
        errors.append("DATASET_CARD.md is empty")
    return errors, data


def summary(data: dict[str, Any]) -> str:
    kinds = [event["kind"] for event in data["events"]]
    return (
        f"{len(kinds)} events ({kinds.count('festival')} festivals, {kinds.count('experience')} experiences), "
        f"{len(data['tiers'])} tiers, {len(data['posts'])} posts, {len(data['personas'])} personas, "
        f"{len(data['sessions'])} sessions, {len(data['weather_rules'])} weather rules, "
        f"{len(data['weather_typical']['days'])} typical days"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate the synthetic dataset.")
    parser.add_argument("--seed-file", type=Path, default=DEFAULT_SEED)
    parser.add_argument("--data", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    errors, data = validate(load_json(args.seed_file), args.data)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        sys.exit(f"validate: {len(errors)} problem(s)")
    print(f"validate: ok, {summary(data)}")


if __name__ == "__main__":
    main()
