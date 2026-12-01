"""Build data/generated/ from data/seed_facts.json (PLAN.md S2). Same seed file in, same bytes out.

Run from services/ml: python -m dataset.build
"""

import argparse
from pathlib import Path
from typing import Any

import numpy as np

from dataset.card import render_card
from dataset.events import build_events
from dataset.files import DEFAULT_OUT, DEFAULT_SEED, load_json, write_json, write_jsonl, write_text
from dataset.personas import build_personas
from dataset.posts import build_posts
from dataset.sessions import simulate
from dataset.tiers import build_tiers, entry_price_eur
from dataset.weather_rules import WEATHER_RULES
from dataset.weather_typical import build_typical

SEED = 42


def build(seed: dict[str, Any]) -> dict[str, Any]:
    # Separate streams, so changing the posts never reshuffles the sessions.
    posts_rng, sessions_rng = np.random.default_rng(SEED).spawn(2)
    events = build_events(seed)
    tiers = build_tiers(seed, events)
    personas = build_personas(seed)
    return {
        "events": events,
        "tiers": tiers,
        "posts": build_posts(events, posts_rng),
        "personas": personas,
        "sessions": simulate(seed, personas, events, entry_price_eur(tiers), sessions_rng),
        "rules": WEATHER_RULES,
        "typical": build_typical(seed),
    }


def write(seed: dict[str, Any], data: dict[str, Any], out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    write_json(out / "events.json", data["events"])
    write_json(out / "tiers.json", data["tiers"])
    write_json(out / "posts.json", data["posts"])
    write_json(out / "personas.json", data["personas"])
    write_jsonl(out / "sessions.jsonl", data["sessions"])
    write_json(out / "weather_rules.json", data["rules"])
    write_json(out / "weather_typical.json", data["typical"])
    write_text(out / "DATASET_CARD.md", render_card(seed, data))


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate the synthetic dataset.")
    parser.add_argument("--seed-file", type=Path, default=DEFAULT_SEED)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    seed = load_json(args.seed_file)
    write(seed, build(seed), args.out)
    print(f"build: wrote {args.out}")


if __name__ == "__main__":
    main()
