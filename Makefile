# Hyperspace. Every target is a thin wrapper over a pnpm script, so the same
# commands work on a machine with no `make`. Synthetic data only.

.PHONY: help install up seed test e2e check reset down logs status

help: ## Show this help
	@grep -E '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "} {printf "  make %-10s %s\n", $$1, $$2}'

install: ## Install dependencies
	pnpm install

up: ## Start everything and wait until every service is healthy
	pnpm stack up

seed: ## Load the SYNTHETIC data (safe to run twice)
	pnpm stack seed

test: ## Start everything, then check generated code, types and licences, run every test, the health check and the browser tests
	pnpm stack up
	pnpm stack seed
	pnpm verify
	pnpm smoke
	pnpm e2e

e2e: ## Run the browser tests against the running app
	pnpm e2e

check: ## Check that every running service is healthy
	pnpm smoke

reset: ## Wipe all data, start clean and seed again
	pnpm stack reset

down: ## Stop everything (data is kept)
	pnpm stack down

logs: ## Show the last lines of each service's log
	pnpm stack logs

status: ## Show what is running
	pnpm stack status
