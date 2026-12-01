"""Request and response bodies. /recommend mirrors RecoRequest and RecoItem in packages/contracts/src/reco.ts."""

import datetime as dt
from typing import Annotated, Literal, Self

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints, model_validator
from pydantic.alias_generators import to_camel

Energy = Literal["chill", "dans", "mosh"]
Group = Literal["solo", "cuplu", "prieteni", "familie"]
Sound = Literal["hip-hop", "latino", "electronic", "rock", "k-pop", "anii-90"]
Locale = Literal["ro", "en"]
ReasonCode = Literal[
    "sound_match", "vibe_match", "group_fit", "budget_fit", "energy_match", "similar_to_liked", "popular", "weather"
]
Id = Annotated[str, StringConstraints(pattern=r"^[a-zA-Z0-9][a-zA-Z0-9_-]*$", max_length=100)]
Tag = Annotated[str, StringConstraints(pattern=r"^[a-z0-9][a-z0-9-]*$", max_length=40)]
Share = Annotated[float, Field(ge=0.0, le=1.0)]


class CamelModel(BaseModel):
    # Unknown keys are dropped, as zod does by default on the API side.
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True, validate_by_alias=True)


class QuizAnswers(CamelModel):
    energy: Energy | None = None
    group: Group | None = None
    sound: list[Sound] = Field(max_length=6)


class RecoContext(CamelModel):
    event_id: Id | None = None  # the event on screen: left out of the results
    date: dt.date | None = None  # the day being planned: picks the weather for multi-day events


class RecoRequest(CamelModel):
    answers: QuizAnswers
    budget_eur: Annotated[int, Field(strict=True, ge=0, le=10_000)] | None = None
    liked: list[Id] = Field(max_length=100)
    disliked: list[Id] = Field(max_length=100)
    context: RecoContext
    k: Annotated[int, Field(strict=True, ge=1, le=20)]
    locale: Locale = "ro"


class Reason(CamelModel):
    code: ReasonCode
    label: str


class RecoItem(CamelModel):
    event_id: str
    score: Share  # estimated click probability after the weather penalty
    reasons: list[Reason]


class RecoResponse(CamelModel):
    items: list[RecoItem]


class GroupFit(CamelModel):
    solo: Share
    cuplu: Share
    prieteni: Share
    familie: Share


class CatalogItem(CamelModel):
    """POST /items: an event created at runtime (S12), ranked without retraining."""

    id: Id
    name: Annotated[str, StringConstraints(min_length=1, max_length=200)]
    description: Annotated[str, StringConstraints(max_length=2000)] = ""
    tags: list[Tag] = Field(min_length=1, max_length=20)
    energy: Annotated[int, Field(strict=True, ge=1, le=5)]
    group_fit: GroupFit
    price_total_cents: Annotated[int, Field(strict=True, ge=0)]  # cheapest tier, fee included
    start: AwareDatetime
    end: AwareDatetime

    @model_validator(mode="after")
    def _ends_after_start(self) -> Self:
        if self.end < self.start:
            raise ValueError("end must not be before start")
        return self


class ItemSaved(CamelModel):
    id: str
    created: bool  # false when an existing item was updated
