# EPS Next: entry points. Run `make help` for the list.

.DEFAULT_GOAL := help
.PHONY: help up data train test-ml seed test test-api drop-test smoke zip

help: ## List the available targets
	@echo "EPS Next: make <target>"
	@echo
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

up: ## Build and start db, ml and api (http://localhost:3000)
	docker compose up --build --detach --wait --wait-timeout 300
	@echo "EPS Next is up: http://localhost:$${API_PORT:-3000}"

data: services/ml/.venv/.dataset-deps ## Generate the synthetic dataset into data/generated/
	cd services/ml && .venv/bin/python -m dataset.build && .venv/bin/python -m dataset.validate

# The pipeline's gitignored venv: only python3 is needed on the host, and pip runs again only when
# the requirements change, so later runs work offline.
services/ml/.venv/.dataset-deps: services/ml/dataset/requirements.txt
	python3 -m venv services/ml/.venv
	services/ml/.venv/bin/pip install --quiet --disable-pip-version-check -r $<
	touch $@

train: services/ml/.venv/.ml-deps ## Train the recommender and write services/ml/artifacts/
	cd services/ml && .venv/bin/python train.py

test-ml: services/ml/.venv/.ml-deps ## Run the ml tests (held-out metrics, /recommend, /items)
	cd services/ml && .venv/bin/python -m pytest

# The same venv, plus the service's packages and the test tools.
services/ml/.venv/.ml-deps: services/ml/requirements.txt services/ml/requirements-dev.txt
	python3 -m venv services/ml/.venv
	services/ml/.venv/bin/pip install --quiet --disable-pip-version-check -r services/ml/requirements-dev.txt
	touch $@

# The db is not published, so the seed runs inside the api container (which also seeds an
# empty database on startup). Idempotent: rows are upserted, live inventory is left alone.
seed: ## Load data/generated/ into Postgres
	docker compose exec -T api node dist/seed/seed.cli.js

test: test-api test-ml ## Run the critical-path tests (api holds and orders, ml /recommend)

# Needs Docker: each test file starts its own throwaway Postgres (Testcontainers).
test-api: ## Run the api tests: holds, orders, idempotency, expiry
	pnpm --filter @eps/contracts build
	pnpm --filter @eps/api test

# Against the running stack (`make up`); plain Node runs the TypeScript (types are stripped).
drop-test: ## 5,000 hold requests for 100 tickets, check zero oversold
	node scripts/drop-test.ts

smoke: ## Hit /api/health and the home page
	bash scripts/smoke.sh

zip: ## Build eps-next.zip from committed files only (HEAD; uncommitted changes stay out)
	@git diff --quiet HEAD || echo "make zip: uncommitted changes are not included" >&2
	git archive --format=zip --prefix=eps-next/ -o eps-next.zip HEAD
	@ls -lh eps-next.zip | awk '{print "make zip: eps-next.zip, " $$5}'
