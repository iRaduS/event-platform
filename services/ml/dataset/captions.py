"""Caption templates in each theme's voice (seed: themes.*.voice). Written for this project, not copied.

Placeholders: {name} (event), {zone} (zone name), {artists} (only the seed's announced_artists).
"""

NIBIRU_FESTIVAL: dict[str, tuple[str, ...]] = {
    "lineup_drop": (
        "Primele nume pentru {name} sunt încă pe orbită. Tu ține-ți gașca aproape.",
        "Lineup-ul {name} se încarcă. Când aterizează, tu afli primul.",
        "Radarul prinde semnale de la {name}. Numele vin. Tu rămâi pe recepție.",
    ),
    "lineup_drop_announced": (
        "{artists} aterizează la {name}. Tu doar urci pe orbită.",
        "Confirmat pentru {name}: {artists}. Restul galaxiei vine din urmă.",
        "Primele stele de la {name}: {artists}. Tu știi deja cu cine vii.",
    ),
    "recap": (
        "Așa arată o noapte în {zone} când toți sunt pe aceeași frecvență. Tu unde ai fost?",
        "{name}, văzut de pe orbită: lumini, refrene și gașca ta în primul rând.",
        "Încă o noapte în care {zone} n-a mai coborât pe Pământ. Tu ești următorul.",
    ),
    "bts": (
        "Culisele {name}: cabluri, lumini și o echipă care nu doarme. Tu vezi doar magia.",
        "Înainte să intri tu în {zone}, verificăm fiecare reflector. De două ori.",
        "Montaj în {zone}. Tu vii la final, când totul strălucește.",
    ),
    "meme": (
        "Tu: „Plec devreme.” Tot tu, la 3 dimineața, la {name}: încă pe orbită.",
        "Gravitația zero nu există. Excepție: tu, la {name}.",
        "Nivelul tău de energie la {name}: supernovă.",
    ),
    "atmosfera": (
        "{zone}, seara. Cerul se face roz și tu știi exact unde trebuie să fii.",
        "Aer de mare, lumini calde, {name}. Tu respiri adânc și intri pe orbită.",
        "Noaptea în {zone} are altă gravitație. Tu o simți din primul pas.",
    ),
}

# Experience names are titles ("Seară pe Promenadă"), so they stand alone instead of filling a grammatical slot.
NIBIRU_EXPERIENCE: dict[str, tuple[str, ...]] = {
    "recap": (
        "{name}. Oameni relaxați, zero grabă. Tu când vii?",
        "{name}: exact cum ți-ai imaginat. Tu ce mai aștepți?",
    ),
    "bts": (
        "{name}, din culise: totul se pune la punct înainte să ajungi tu.",
        "{name}: fiecare detaliu, pe orbita lui. Tu doar apari.",
    ),
    "meme": (
        "{name}. Efect secundar: zâmbet pe orbită, fără oprire.",
        "Planul tău: cinci minute. {name}: o orbită întreagă.",
    ),
    "atmosfera": (
        "{zone}, cu marea la doi pași. Tu alegi ritmul.",
        "Lumini calde, aer sărat, {name}. Tu respiri și încetinești.",
        "{name}: aici timpul curge altfel. Tu doar te lași purtat.",
    ),
}

BEACH_PLEASE_FESTIVAL: dict[str, tuple[str, ...]] = {
    "lineup_drop": (
        "Lineup? Încă secret. Răbdarea ta? Testată.",
        "Numele vin. Nu azi. Stai pe aproape.",
        "Lineup-ul {name}? Nu-ți spunem. Încă.",
    ),
    "recap": (
        "Asta e {name}. Gălăgie. Bass. Zero regrete.",
        "Ai fost? Știi. N-ai fost? Afli.",
        "Cinci zile. Somn puțin. Amintiri multe.",
    ),
    "bts": (
        "Culise. Cabluri. Cafea. Multă cafea.",
        "Noi testăm boxele. Vecinii testează răbdarea.",
        "Scena crește. Tu încălzește-ți vocea.",
    ),
    "meme": (
        "Somnul? Supraevaluat.",
        "„Mă întorc devreme.” Sigur. Absolut sigur.",
        "Planul: o zi. Realitatea: cinci.",
    ),
    "atmosfera": (
        "Bass-ul pornește. Restul dispare.",
        "Lumini. Fum. Mii de voci. Atât.",
        "{zone}. Noaptea. Tu în primul rând.",
    ),
}


def templates_for(brand: str, kind: str) -> dict[str, tuple[str, ...]]:
    """Template set for an event's brand and kind (festival or experience)."""
    if brand == "beach-please":
        return BEACH_PLEASE_FESTIVAL
    return NIBIRU_FESTIVAL if kind == "festival" else NIBIRU_EXPERIENCE
