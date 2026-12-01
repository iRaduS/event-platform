"""posts.json: 120 synthetic posts from templates, 10 per festival and 5 per resort experience."""

from collections import Counter
from typing import Any

import numpy as np

from dataset.captions import templates_for

FESTIVAL_KINDS = ("lineup_drop",) * 2 + ("recap",) * 2 + ("bts",) * 2 + ("meme",) * 2 + ("atmosfera",) * 2
EXPERIENCE_KINDS = ("recap", "bts", "meme", "atmosfera", "atmosfera")  # no lineup to announce
ENERGY_SHIFT = {"lineup_drop": 0, "recap": 1, "bts": -1, "meme": 0, "atmosfera": -1}
BASE_ENGAGEMENT = {"lineup_drop": 0.7, "recap": 0.5, "bts": 0.35, "meme": 0.6, "atmosfera": 0.45}
ENGAGEMENT_SD = 0.12
BRAND_HASHTAG = {"nibiru": "#nibiru", "beach-please": "#beachplease"}
# The seed's zone names spelled with diacritics, plus the two demo zones.
ZONE_NAMES = {
    "arena": "NIBIRU Arena",
    "promenada": "Promenada",
    "beraria": "Berăria NIBIRU",
    "the-fool": "The Fool",
    "hype-play": "Hype Play",
    "plaja": "Plaja",
    "camping": "Campingul NIBIRU",
}


def build_posts(events: list[dict[str, Any]], rng: np.random.Generator) -> list[dict[str, Any]]:
    posts: list[dict[str, Any]] = []
    for event in events:
        templates = templates_for(event["brand"], event["kind"])
        kinds = FESTIVAL_KINDS if event["kind"] == "festival" else EXPERIENCE_KINDS
        for kind, count in Counter(kinds).items():
            options = templates[_template_key(kind, event, templates)]
            for index in rng.permutation(len(options))[:count]:
                caption = options[index].format(
                    name=event["name"], zone=ZONE_NAMES[event["zone"]], artists=_join(event["announced_artists"])
                )
                posts.append(_post(len(posts) + 1, event, kind, caption, rng))
    return posts


def _template_key(kind: str, event: dict[str, Any], templates: dict[str, tuple[str, ...]]) -> str:
    announced = f"{kind}_announced"
    return announced if event["announced_artists"] and announced in templates else kind


def _post(number: int, event: dict[str, Any], kind: str, caption: str, rng: np.random.Generator) -> dict[str, Any]:
    count = min(len(event["tags"]), 2 + int(rng.integers(2)))
    tags = [event["tags"][i] for i in sorted(rng.choice(len(event["tags"]), size=count, replace=False))]
    engagement = BASE_ENGAGEMENT[kind] + rng.normal(0.0, ENGAGEMENT_SD)
    hashtags = ["#" + event["id"].replace("-", ""), BRAND_HASHTAG[event["brand"]], "#" + tags[0].replace("-", "")]
    return {
        "id": f"post-{number:03d}",
        "event_id": event["id"],
        "kind": kind,
        "caption": caption,
        "hashtags": list(dict.fromkeys(hashtags)),
        "tags": tags,
        "energy": min(5, max(1, event["energy"] + ENERGY_SHIFT[kind])),
        "engagement": round(min(0.99, max(0.02, engagement)), 3),
        "synthetic": True,
    }


def _join(names: list[str]) -> str:
    if len(names) <= 1:
        return "".join(names)
    return ", ".join(names[:-1]) + " și " + names[-1]
