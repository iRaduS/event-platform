"""Synthetic enrichment for the 7 real 2027 festivals: tags, energy, group fit and copy in the brand voice.

Names, dates, zones, genres and announced artists stay as in the seed; only what is here is invented.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class FestivalProfile:
    extra_tags: tuple[str, ...]
    energy: int
    group_fit: tuple[float, float, float, float]  # solo, cuplu, prieteni, familie
    description: str


FESTIVAL_PROFILES: dict[str, FestivalProfile] = {
    "beach-please-2027": FestivalProfile(
        extra_tags=("mosh", "noapte"),
        energy=5,
        group_fit=(0.5, 0.6, 1.0, 0.2),
        description=(
            "Cinci zile de hip-hop și trap. Arena din Costinești. Lineup-ul? Încă secret. "
            "Bilete nominale. Până la 8 rate. Totul cashless. De la 14 ani."
        ),
    ),
    "galaxia-2027": FestivalProfile(
        # "electronic" comes from the 2026 lineup, which the seed keeps as a genre reference for tags.
        extra_tags=("electronic", "dans", "noapte"),
        energy=4,
        group_fit=(0.4, 0.7, 1.0, 0.3),
        description=(
            "Patru nopți pe orbita latino: reggaeton, pop și dance în NIBIRU Arena. "
            "Primele nume anunțate sunt Becky G și Lucenzo. Tu aduci gașca, Arena aduce gravitația."
        ),
    ),
    "nebula-x-2027": FestivalProfile(
        extra_tags=("dans", "noapte", "lasere"),
        energy=4,
        group_fit=(0.8, 0.6, 0.8, 0.1),
        description=(
            "Patru nopți de electronic, house și techno sub cerul din Costinești. "
            "Artiștii nu sunt anunțați încă. Tu vii pentru drop, laserele fac restul."
        ),
    ),
    "rock-days-2027": FestivalProfile(
        extra_tags=("mosh", "noapte", "bere"),
        energy=5,
        group_fit=(0.6, 0.6, 0.9, 0.3),
        description=(
            "Două zile de rock în NIBIRU Arena: chitare tari, mosh pit și stele deasupra. "
            "Artiștii nu sunt anunțați încă. Tu îți păstrezi vocea pentru refren."
        ),
    ),
    "k-pop-days-2027": FestivalProfile(
        extra_tags=("dans",),
        energy=4,
        group_fit=(0.6, 0.4, 0.8, 0.7),
        description=(
            "Trei zile de K-pop în NIBIRU Arena: coregrafii, lightstick-uri și o galaxie întreagă "
            "care cântă cu tine. Artiștii nu sunt anunțați încă."
        ),
    ),
    "stardust-2027": FestivalProfile(
        extra_tags=("dans", "noapte"),
        energy=3,
        group_fit=(0.4, 0.9, 0.8, 0.5),
        description=(
            "Trei nopți de anii '90, dance și pop. Refrenele pe care le știi pe de rost, "
            "într-o Arenă plină de praf de stele. Artiștii nu sunt anunțați încă."
        ),
    ),
    "retrograde-2027": FestivalProfile(
        extra_tags=("dans", "noapte"),
        energy=3,
        group_fit=(0.4, 0.9, 0.7, 0.3),
        description=(
            "Trei nopți de retro, pop și R&B. Robin Thicke e primul nume anunțat. "
            "Tu dai timpul înapoi și rămâi pe orbită până dimineața."
        ),
    ),
}
