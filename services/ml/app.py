"""EPS Next recommender service: loads the artifacts train.py built and serves the routes in reco/routes.py."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from dataset.files import DEFAULT_OUT
from reco.artifacts import ARTIFACTS_DIR
from reco.recommender import Recommender
from reco.routes import router


def create_app(artifacts_dir: Path = ARTIFACTS_DIR, data_dir: Path = DEFAULT_OUT) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.recommender = Recommender.load(artifacts_dir, data_dir)
        yield

    app = FastAPI(title="EPS Next ML", lifespan=lifespan)
    app.include_router(router)
    return app


app = create_app()
