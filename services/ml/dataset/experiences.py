"""The 10 recurring resort experiences from PLAN.md S2. All of them are synthetic (demo).

Zones come from the seed's venue, except "plaja" and "camping", which are demo zones.
"""

from dataclasses import dataclass

DEMO_ZONES = ("plaja", "camping")


@dataclass(frozen=True)
class Experience:
    id: str
    name: str
    zone: str
    daytime: str
    hours: tuple[str, str]
    energy: int
    tags: tuple[str, ...]
    group_fit: tuple[float, float, float, float]  # solo, cuplu, prieteni, familie
    min_age: int
    description: str


EXPERIENCES: tuple[Experience, ...] = (
    Experience(
        "promenada-seara", "Seară pe Promenadă", "promenada", "evening", ("19:00", "23:30"), 2,
        ("mancare", "relax", "chill"), (0.5, 0.9, 0.8, 0.8), 0,
        "Restaurante, show-uri zilnice și parcul de distracții, pe aceeași orbită. "
        "Tu îți alegi seara, Promenada are grijă de rest.",
    ),
    Experience(
        "beraria-nibiru", "Seară la Berăria NIBIRU", "beraria", "evening", ("18:00", "23:59"), 3,
        ("bere", "mancare"), (0.4, 0.7, 1.0, 0.4), 0,
        "Circa o mie de locuri, bere rece și mâncare pe săturate. Tu aduci prietenii, masa vă așteaptă.",
    ),
    Experience(
        "stand-up-the-fool", "Stand-up la The Fool", "the-fool", "night", ("21:00", "23:00"), 2,
        ("stand-up", "noapte", "chill"), (0.6, 0.9, 0.9, 0.2), 16,
        "Stand-up în aer liber, sub cerul de vară. Tu râzi până rămâi fără oxigen.",
    ),
    Experience(
        "hype-play", "Hype Play", "hype-play", "day", ("10:00", "20:00"), 2,
        ("copii",), (0.1, 0.2, 0.2, 1.0), 0,
        "Circa 3.500 mp de joacă pentru cei mici. Ei explorează, tu îți tragi sufletul.",
    ),
    Experience(
        "muzeul-planetelor", "Muzeul Planetelor", "promenada", "day", ("10:00", "22:00"), 1,
        ("copii", "relax", "chill"), (0.6, 0.6, 0.4, 0.9), 0,
        "Călătorești printre planete fără să ieși de pe Promenadă. Bun pentru curioșii de orice vârstă.",
    ),
    Experience(
        "dimineata-la-plaja", "Dimineață la plajă", "plaja", "morning", ("07:00", "10:00"), 1,
        ("plaja", "relax", "chill"), (0.8, 0.8, 0.5, 0.8), 0,
        "Îți începi ziua cu marea liniștită și nisipul încă răcoros. Șezlong, cafea și zero grabă.",
    ),
    Experience(
        "apus-pe-promenada", "Apus pe Promenadă", "promenada", "sunset", ("19:30", "21:00"), 1,
        ("apus", "relax", "mancare", "chill"), (0.5, 1.0, 0.6, 0.6), 0,
        "Prinzi apusul de pe Promenadă, cu cerul în roz și o masă bună în față. Orbita ta, la viteză mică.",
    ),
    Experience(
        "zona-vip", "Zonă VIP", "promenada", "night", ("20:00", "23:59"), 3,
        ("vip", "noapte"), (0.3, 0.8, 0.8, 0.1), 18,
        "Lounge pe Promenadă, cu bar dedicat și loc să respiri. Tu stai pe orbita ta, departe de cozi.",
    ),
    Experience(
        "camping-nibiru", "Camping NIBIRU", "camping", "night", ("14:00", "23:59"), 3,
        ("camping", "noapte"), (0.4, 0.5, 1.0, 0.2), 16,
        "Îți pui cortul aproape de Arenă și de mare. Dormi puțin, trăiești mult, te trezești cu valurile.",
    ),
    Experience(
        "show-lasere", "Show de lasere", "promenada", "night", ("22:00", "22:30"), 3,
        ("lasere", "noapte", "electronic"), (0.6, 0.8, 0.8, 0.8), 0,
        "Lasere, muzică electronică și cerul nopții pe post de ecran. "
        "Tu te uiți în sus și uiți de gravitație.",
    ),
)
