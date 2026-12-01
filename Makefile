# EPS Next: entry points. Run `make help` for the list.
# Targets not implemented yet fail loudly with the plan step that brings them,
# so a placeholder can never pass for a green check.

.DEFAULT_GOAL := help
.PHONY: help up data train test-ml seed test drop-test smoke zip

todo = @echo "make $@: not implemented yet (arrives in $(1), see PLAN.md)" >&2; exit 1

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

seed: ## Load data/generated/ into Postgres
	$(call todo,S3)

test: ## Run the critical-path tests (api holds and orders, ml /recommend)
	$(call todo,S4)

drop-test: ## 5,000 hold requests for 100 tickets, check zero oversold
	$(call todo,S7)

smoke: ## Hit /api/health and the home page
	bash scripts/smoke.sh

zip: ## Build eps-next.zip from committed files only
	$(call todo,S16)
