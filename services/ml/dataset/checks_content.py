"""Checks for posts.json and for the rule that only the seed's announced artists are named."""

import re
from collections import Counter, defaultdict
from typing import Any

from dataset import schema

POSTS_PER_EVENT = {"festival": 10, "experience": 5}
POST_KINDS = {"lineup_drop", "recap", "bts", "meme", "atmosfera"}

Row = dict[str, Any]


def check_posts(events: list[Row], posts: list[Row]) -> list[str]:
    expected = {event["id"]: POSTS_PER_EVENT[event["kind"]] for event in events}
    errors = schema.rows_errors(posts, schema.POST, "posts", sum(expected.values()))
    if errors:
        return errors
    per_event = Counter(post["event_id"] for post in posts)
    errors += [f"posts: {event_id} has {per_event[event_id]}, expected {n}" for event_id, n in expected.items()
               if per_event[event_id] != n]
    by_id = {event["id"]: event for event in events}
    for post in posts:
        event = by_id.get(post["event_id"], {"tags": [], "kind": None})
        checks = [
            (post["synthetic"] is True, "must be labelled synthetic"),
            (post["kind"] in POST_KINDS, "unknown kind"),
            (post["kind"] != "lineup_drop" or event["kind"] == "festival", "lineup_drop only for festivals"),
            (1 <= post["energy"] <= 5 and 0 <= post["engagement"] <= 1, "energy or engagement out of range"),
            (post["tags"] and set(post["tags"]) <= set(event["tags"]), "tags must come from the event"),
            (post["caption"].strip() and all(tag.startswith("#") for tag in post["hashtags"]), "caption, hashtags"),
        ]
        errors += [f"posts[{post['id']}]: {message}" for ok, message in checks if not ok]
    return errors


def check_artists(seed: Row, events: list[Row], tiers: list[Row], posts: list[Row]) -> list[str]:
    """No artist from the seed (2027 announced or 2026 reference) may appear outside their 2027 event."""
    reference = [names for names in seed["lineup_2026_reference"].values() if isinstance(names, list)]
    artists = sorted({name for fact in seed["events_2027"] for name in fact["announced_artists"]}
                     | {name for names in reference for name in names})
    texts: dict[str, list[str]] = defaultdict(list)
    for event in events:
        texts[event["id"]] += [event["name"], event["description"]]
    for tier in tiers:
        texts[tier["event_id"]].append(tier["name"])
    for post in posts:
        texts[post["event_id"]] += [post["caption"], *post["hashtags"]]
    errors = []
    for event in events:
        for artist in sorted(set(artists) - set(event["announced_artists"])):
            pattern = re.compile(rf"\b{re.escape(artist)}\b", re.IGNORECASE)
            if any(pattern.search(text) for text in texts[event["id"]]):
                errors.append(f"artists: {artist} is named for {event['id']} but not announced for it")
    return errors
