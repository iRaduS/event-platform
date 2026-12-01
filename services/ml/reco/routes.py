"""HTTP routes. Internal only: the api container is the sole client, through ML_URL."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request, Response, status

from reco.recommender import Recommender
from reco.schemas import CatalogItem, ItemSaved, RecoRequest, RecoResponse

router = APIRouter()


def get_recommender(request: Request) -> Recommender:
    return request.app.state.recommender


RecommenderDep = Annotated[Recommender, Depends(get_recommender)]


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.post("/recommend")
def recommend(body: RecoRequest, recommender: RecommenderDep) -> RecoResponse:
    return recommender.recommend(body)


@router.post("/items", status_code=status.HTTP_201_CREATED)
def save_item(body: CatalogItem, response: Response, recommender: RecommenderDep) -> ItemSaved:
    """201 for a new item, 200 when an existing one was updated."""
    created = recommender.save_item(body)
    if not created:
        response.status_code = status.HTTP_200_OK
    return ItemSaved(id=body.id, created=created)


@router.get("/model")
def model_card(recommender: RecommenderDep) -> dict[str, Any]:
    """The model card: features, learned weights and held-out metrics, as train.py wrote them."""
    return recommender.model_card
