.PHONY: setup dev dev-backend dev-frontend check lint types security complexity test verify fix ci clean
.PHONY: setup-backend setup-frontend setup-hooks lint-backend lint-frontend types-backend types-frontend
.PHONY: security-backend complexity-backend test-backend test-frontend verify-backend fix-backend fix-frontend

# ============================================================================
# Setup
# ============================================================================

setup: setup-backend setup-frontend setup-hooks

setup-backend:
	cd backend && uv sync --all-extras

setup-frontend:
	cd frontend && bun install

setup-hooks:
	pre-commit install

# ============================================================================
# Development
# ============================================================================

dev:
	@echo "Starting backend and frontend..."
	$(MAKE) -j2 dev-backend dev-frontend

dev-backend:
	cd backend && uv run uvicorn synergi.main:app --reload --port 8000

dev-frontend:
	cd frontend && bun run dev

# ============================================================================
# Quality Checks (Backpressure)
# ============================================================================

check: lint types security complexity test
	@echo "All checks passed!"

lint: lint-backend lint-frontend

lint-backend:
	cd backend && uv run ruff check src/ tests/
	cd backend && uv run ruff format --check src/ tests/

lint-frontend:
	cd frontend && bun run check

types: types-backend types-frontend

types-backend:
	cd backend && uv run basedpyright src/

types-frontend:
	cd frontend && bunx tsc --noEmit

security: security-backend

security-backend:
	cd backend && uv run bandit -r src/ -q
	cd backend && uv run semgrep scan --config auto src/ --quiet

complexity: complexity-backend

complexity-backend:
	cd backend && uv run radon cc src/ -s -n C --total-average

# Frontend complexity is checked by Biome's noExcessiveCognitiveComplexity rule

test: test-backend test-frontend

test-backend:
	cd backend && uv run pytest tests/ -v

test-frontend:
	cd frontend && bun run test

# ============================================================================
# Deep Verification (On-demand)
# ============================================================================

verify: verify-backend

verify-backend:
	cd backend && uv run pytest tests/ -v --hypothesis-profile=ci
	cd backend && PYTHONPATH=src uv run crosshair check synergi.main

# ============================================================================
# Fix
# ============================================================================

fix: fix-backend fix-frontend

fix-backend:
	cd backend && uv run ruff check --fix src/ tests/
	cd backend && uv run ruff format src/ tests/

fix-frontend:
	cd frontend && bun run check:fix

# ============================================================================
# CI
# ============================================================================

ci: check
	@echo "CI passed!"

# ============================================================================
# Clean
# ============================================================================

clean:
	rm -rf backend/.venv backend/.ruff_cache backend/.pytest_cache
	rm -rf frontend/node_modules frontend/dist frontend/storybook-static
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
