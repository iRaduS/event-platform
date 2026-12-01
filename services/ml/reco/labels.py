"""Reason labels in Romanian and English: short chips in the voice of the design's "De ce?" ("ai ales Latino")."""

from collections.abc import Sequence

from reco.schemas import Locale

Text = dict[Locale, str]

SOUNDS: dict[str, Text] = {
    "hip-hop": {"ro": "Hip-hop", "en": "Hip-hop"},
    "latino": {"ro": "Latino", "en": "Latino"},
    "electronic": {"ro": "Electronic", "en": "Electronic"},
    "rock": {"ro": "Rock", "en": "Rock"},
    "k-pop": {"ro": "K-pop", "en": "K-pop"},
    "anii-90": {"ro": "anii '90", "en": "the '90s"},
}
GROUPS: dict[str, Text] = {
    "solo": {"ro": "vii singur", "en": "you're coming solo"},
    "cuplu": {"ro": "vii în doi", "en": "you're coming as a couple"},
    "prieteni": {"ro": "vii cu prietenii", "en": "you're coming with friends"},
    "familie": {"ro": "vii cu familia", "en": "you're coming with family"},
}
ENERGIES: dict[str, Text] = {
    "chill": {"ro": "vrei ceva lejer", "en": "you want it laid-back"},
    "dans": {"ro": "dansezi toată noaptea", "en": "you dance all night"},
    "mosh": {"ro": "vrei mosh pit", "en": "you want a mosh pit"},
}
WEATHER: dict[str, Text] = {
    "uv-high": {"ro": "UV ridicat la prânz", "en": "high UV at midday"},
    "heat": {"ro": "caniculă ziua", "en": "daytime heat"},
}
TYPICAL: Text = {"ro": "tipic pentru perioadă", "en": "typical for the season"}
VIBE: Text = {"ro": "pe vibe-ul tău", "en": "matches your vibe"}
BUDGET: Text = {"ro": "intră în bugetul tău", "en": "fits your budget"}
POPULAR: Text = {"ro": "printre cele mai alese", "en": "a popular pick"}
LIKED: Text = {"ro": "ți-a plăcut", "en": "you liked it"}
PICKED: Text = {"ro": "ai ales {}", "en": "you picked {}"}
SIMILAR: Text = {"ro": "seamănă cu {}", "en": "like {}"}
AND: Text = {"ro": "și", "en": "and"}


def picked(sounds: Sequence[str], locale: Locale) -> str:
    names = [SOUNDS[sound][locale] for sound in sounds]
    listed = names[0] if len(names) == 1 else f"{', '.join(names[:-1])} {AND[locale]} {names[-1]}"
    return PICKED[locale].format(listed)


def similar_to(name: str, locale: Locale) -> str:
    return SIMILAR[locale].format(name)


def weather(rule: str, locale: Locale) -> str:
    return f"{WEATHER[rule][locale]} ({TYPICAL[locale]})"
