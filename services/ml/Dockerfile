# syntax=docker/dockerfile:1
# Build context: the repository root. The build regenerates the synthetic data from the seed, validates it
# and trains the recommender, so the container downloads and trains nothing at runtime. No torch.
# Pinned by the multi-platform index digest: the same image on amd64 and arm64.
FROM python:3.15-slim@sha256:08a4c22c92b79ec821a7ad49768480039ee5b7accac3955228e75366e30abc8e

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Mirrors the repo layout: dataset/files.py finds data/ two levels above services/ml.
WORKDIR /app/services/ml

COPY services/ml/requirements.txt ./
RUN pip install -r requirements.txt

# COPY keeps the build context's modes (an archive unpacked under umask 077 gives 600) and the
# service runs as another user, so each RUN below first makes the files just copied readable.
# Same numpy pin as dataset/requirements.txt, so these files match data/generated/ byte for byte.
COPY data/seed_facts.json /app/data/
COPY services/ml/dataset ./dataset
RUN chmod -R a+rX /app/data dataset \
 && python -m dataset.build && python -m dataset.validate

COPY services/ml/app.py services/ml/features.py services/ml/train.py ./
COPY services/ml/reco ./reco
RUN chmod -R a+rX app.py features.py train.py reco \
 && python train.py

RUN useradd --system --uid 10001 --no-create-home ml
USER ml

EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
