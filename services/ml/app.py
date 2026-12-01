"""EPS Next recommender service. Internal only: the api container is its sole client."""

from fastapi import FastAPI

app = FastAPI(title="EPS Next ML")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
