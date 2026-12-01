"""Demo pricing inputs for tiers.py: ladders, entry prices, capacities and rise dates (EUR cents)."""

from dataclasses import dataclass
from datetime import date, timedelta

FEE_PER_MILLE = 175  # demo issuance fee, 17.5 % of the price; it stays fixed when the price rises
RISE_PERCENT = 15
SECOND_RISE = timedelta(weeks=6)
SOLD_OUT_DEMO_TIER, SOLD_OUT_DEMO_CAPACITY = "galaxia-2027-ultra-vip", 6  # one 6-ticket hold empties it


@dataclass(frozen=True)
class Step:
    name: str
    price_percent: int  # of the festival's entry price
    capacity_per_mille: int  # of the festival's entry capacity
    rise: int | None  # 0: first rise date, 1: six weeks later, None: no rise


@dataclass(frozen=True)
class Pricing:
    entry_price_cents: int | None  # None: anchored to the seed's public price
    entry_capacity: int
    first_rise: date


NIBIRU_LADDER = (
    Step("Acces General", 100, 1000, 0),
    Step("Acces General Plus", 125, 200, 0),
    Step("VIP", 180, 60, 1),
    Step("Ultra VIP", 240, 10, None),
)
# Shape for the seed's six Beach, Please! ticket types, in the seed's order.
BEACH_PLEASE_SHAPE = ((100, 1000, 0), (125, 250, 0), (155, 150, 1), (185, 60, 1), (260, 12, None), (320, 5, None))

PRICING: dict[str, Pricing] = {
    "beach-please-2027": Pricing(11900, 30000, date(2026, 12, 20)),
    "galaxia-2027": Pricing(None, 18000, date(2026, 12, 15)),
    "nebula-x-2027": Pricing(7900, 12000, date(2027, 1, 10)),
    "rock-days-2027": Pricing(5500, 8000, date(2027, 1, 31)),
    "k-pop-days-2027": Pricing(6900, 9000, date(2027, 2, 14)),
    "stardust-2027": Pricing(6500, 10000, date(2027, 2, 28)),
    "retrograde-2027": Pricing(6900, 9000, date(2027, 3, 15)),
}

EXPERIENCE_TIERS: dict[str, tuple[str, int, int]] = {  # name, price_cents, capacity
    "promenada-seara": ("Acces Promenadă · o seară", 200, 4000),
    "beraria-nibiru": ("Loc rezervat · o seară", 1500, 1000),
    "stand-up-the-fool": ("Bilet stand-up", 2500, 400),
    "hype-play": ("Acces Hype Play · 2 ore", 1200, 600),
    "muzeul-planetelor": ("Bilet Muzeul Planetelor", 1000, 800),
    "dimineata-la-plaja": ("Șezlong și cafea", 1200, 300),
    "apus-pe-promenada": ("Loc pe terasă la apus", 1000, 200),
    "zona-vip": ("Acces Zonă VIP · o seară", 6000, 150),
    "camping-nibiru": ("Loc de cort · 4 nopți", 4500, 2000),
    "show-lasere": ("Bilet show de lasere", 800, 1500),
}
