"""POST /recommend: the M1 milestone, reasons, exclusions, the weather penalty and latency."""

from statistics import median
from time import perf_counter
from typing import Any

from fastapi.testclient import TestClient

from tests.support import GASCA_CLUJ, recommend

FAMILY: dict[str, Any] = {
    "answers": {"energy": "chill", "group": "familie", "sound": []},
    "budgetEur": 60,
    "liked": [],
    "disliked": [],
    "context": {},
    "k": 20,
}


def test_gasca_cluj_gets_galaxia_first_with_reasons(client: TestClient) -> None:
    items = recommend(client, GASCA_CLUJ)
    assert items[0]["eventId"] == "galaxia-2027"
    assert len(items) == 4
    assert all(item["reasons"] for item in items)
    assert {"code": "sound_match", "label": "ai ales Latino și Electronic"} in items[0]["reasons"]


def test_reason_labels_follow_the_locale(client: TestClient) -> None:
    items = recommend(client, GASCA_CLUJ | {"locale": "en"})
    assert {"code": "sound_match", "label": "you picked Latino and Electronic"} in items[0]["reasons"]


def test_disliked_and_on_screen_events_are_left_out(client: TestClient) -> None:
    body = GASCA_CLUJ | {"disliked": ["galaxia-2027"], "context": {"eventId": "nebula-x-2027"}, "k": 20}
    ids = [item["eventId"] for item in recommend(client, body)]
    assert len(ids) == 15
    assert "galaxia-2027" not in ids
    assert "nebula-x-2027" not in ids


def test_typical_uv_lowers_midday_items_for_families_only(client: TestClient) -> None:
    def hype_play(body: dict[str, Any]) -> dict[str, Any]:
        return next(item for item in recommend(client, body) if item["eventId"] == "hype-play")

    family = hype_play(FAMILY)
    couple = hype_play(FAMILY | {"answers": FAMILY["answers"] | {"group": "cuplu"}})
    assert {"code": "weather", "label": "UV ridicat la prânz (tipic pentru perioadă)"} in family["reasons"]
    assert all(reason["code"] != "weather" for reason in couple["reasons"])


def test_recommend_answers_in_under_50_ms(client: TestClient) -> None:
    for _ in range(5):
        recommend(client, GASCA_CLUJ)
    timings = []
    for _ in range(25):
        start = perf_counter()
        recommend(client, GASCA_CLUJ)
        timings.append(perf_counter() - start)
    assert median(timings) < 0.050, f"median {median(timings) * 1000:.1f} ms"
