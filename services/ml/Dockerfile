# syntax=docker/dockerfile:1
# Build context: the repository root (S4 reads data/ here to train at build time).
FROM python:3.15-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY services/ml/requirements.txt ./
RUN pip install -r requirements.txt

COPY services/ml/app.py ./

RUN useradd --system --uid 10001 --no-create-home ml
USER ml

EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
