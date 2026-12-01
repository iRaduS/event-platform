"""Reasons: the features that actually lifted an item, as chips, plus any weather alert that lowered it.

A feature's lift is its weight times its standardized value, the log-odds it adds over the average training
impression. Lifts of at least MIN_LIFT become reasons, strongest first, at most MAX_REASONS. A skipped quiz
answer is imputed with the mean, so it lifts nothing and never becomes a reason.
"""

import numpy as np

from features import FEATURES, Profile
from reco import labels
from reco.items import Item
from reco.schemas import Locale, Reason
from reco.weather import Penalty

MIN_LIFT = 0.1
MAX_REASONS = 3


def explain(
    lifts: np.ndarray, item: Item, profile: Profile, liked_label: str | None, penalty: Penalty, locale: Locale
) -> list[Reason]:
    """liked_label names the liked item this one resembles, if any; it decides how text similarity reads."""
    ranked = sorted(zip(lifts.tolist(), FEATURES, strict=True), reverse=True)
    lifted = [_reason(feature, item, profile, liked_label, locale) for lift, feature in ranked if lift >= MIN_LIFT]
    reasons = [reason for reason in lifted if reason is not None][:MAX_REASONS]
    return reasons + [Reason(code="weather", label=labels.weather(rule, locale)) for rule in penalty.rules]


def _reason(feature: str, item: Item, profile: Profile, liked_label: str | None, locale: Locale) -> Reason | None:
    match feature:
        case "tag_overlap":
            matched = [sound for sound in profile.sound if sound in item.tags]
            return Reason(code="sound_match", label=labels.picked(matched, locale)) if matched else None
        case "cos_sim" if liked_label:
            return Reason(code="similar_to_liked", label=liked_label)
        case "cos_sim":
            return Reason(code="vibe_match", label=labels.VIBE[locale])
        case "group_fit" if profile.group:
            return Reason(code="group_fit", label=labels.GROUPS[profile.group][locale])
        case "budget_fit":
            return Reason(code="budget_fit", label=labels.BUDGET[locale])
        case "energy_gap" if profile.energy:
            return Reason(code="energy_match", label=labels.ENERGIES[profile.energy][locale])
        case "popularity":
            return Reason(code="popular", label=labels.POPULAR[locale])
        case _:
            return None
