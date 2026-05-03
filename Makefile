.PHONY: setup dev dev-backend dev-frontend check lint types security complexity test verify fix ci clean
.PHONY: setup-backend setup-frontend setup-hooks lint-backend lint-frontend types-backend types-frontend
.PHONY: security-backend security-frontend complexity-backend complexity-frontend test-backend test-frontend
.PHONY: verify-backend verify-frontend done-backend done-frontend fix-backend fix-frontend
.PHONY: build-frontend deadcode-frontend contracts-frontend audit audit-backend audit-frontend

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
	pre-commit install --hook-type pre-push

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

security: security-backend security-frontend

security-backend:
	cd backend && uv run bandit -r src/ -q
	cd backend && uv run semgrep scan --config auto src/ --quiet

security-frontend:
	@echo "=== Dependency Audit ==="
	-cd frontend && npm audit --audit-level=moderate 2>/dev/null || true
	@echo "=== Code Security Lint ==="
	cd frontend && bun run security

complexity: complexity-backend complexity-frontend

complexity-backend:
	cd backend && uv run radon cc src/ -s -n C --total-average

complexity-frontend:
	cd frontend && bun run complexity

test: test-backend test-frontend

test-backend:
	cd backend && uv run pytest tests/ -v

test-frontend:
	cd frontend && bun run test

build-frontend:
	cd frontend && bun run build

deadcode-frontend:
	cd frontend && bun run deadcode

contracts-frontend:
	@echo "=== Contract Verification ==="
	@echo "  Checking property tests exist for all machines..."
	@missing=0; \
	for machine in frontend/src/machines/*.machine.ts; do \
		base=$$(basename "$$machine" .machine.ts); \
		prop_test="frontend/src/machines/$$base.machine.property.test.ts"; \
		if [ -f "$$prop_test" ]; then \
			echo "  ✅ $$base"; \
		else \
			echo "  ❌ $$base — missing property tests"; \
			missing=1; \
		fi; \
	done; \
	if [ $$missing -eq 1 ]; then \
		echo "  FAIL: All machines must have property-based tests."; \
		exit 1; \
	fi

# ============================================================================
# Deep Verification (On-demand)
# ============================================================================

verify: verify-backend verify-frontend

verify-backend: lint-backend types-backend security-backend complexity-backend
	@echo "=== Running tests with coverage ==="
	cd backend && uv run pytest tests/ -v --cov=src/synergi --cov-fail-under=80
	@echo "=== Running CrossHair contract verification ==="
	cd backend && uv run crosshair check src/synergi/domain/ --analysis_kind=PEP316 --verbose
	@echo "=== All backend gates passed ==="

# Single command to verify backend is done - exits non-zero if any gate fails
done-backend: verify-backend
	@echo "✅ Backend complete - all quality gates passed"

verify-frontend: lint-frontend types-frontend complexity-frontend deadcode-frontend security-frontend build-frontend
	@echo "=== Running tests with coverage ==="
	cd frontend && bun run test:coverage
	@echo "=== Verifying contracts ==="
	$(MAKE) contracts-frontend
	@echo "=== All frontend gates passed ==="

# Single command to verify frontend is done - exits non-zero if any gate fails
done-frontend: verify-frontend
	@echo "✅ Frontend complete - all quality gates passed"

# ============================================================================
# Audit (Full Report)
# ============================================================================

audit: audit-backend audit-frontend
	@echo ""
	@echo "=== Audit Complete ==="

audit-backend:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "BACKEND AUDIT"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "--- Lint ---"
	cd backend && uv run ruff check src/ tests/
	@echo "--- Types ---"
	cd backend && uv run basedpyright src/
	@echo "--- Complexity ---"
	cd backend && uv run radon cc src/ -s -n C --total-average
	@echo "--- Security ---"
	cd backend && uv run bandit -r src/ -q
	cd backend && uv run semgrep scan --config auto src/ --quiet
	@echo "--- Tests ---"
	cd backend && uv run pytest tests/ -q --cov=src/synergi --cov-fail-under=80
	@echo "--- Contracts ---"
	cd backend && uv run crosshair check src/synergi/domain/ --analysis_kind=PEP316 --verbose

audit-frontend:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "FRONTEND AUDIT"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "--- Lint ---"
	cd frontend && bun run check
	@echo "--- Types ---"
	cd frontend && bunx tsc --noEmit
	@echo "--- Complexity ---"
	cd frontend && bun run complexity
	@echo "--- Dead Code ---"
	cd frontend && bun run deadcode
	@echo "--- Security ---"
	-cd frontend && npm audit --audit-level=moderate 2>/dev/null || true
	cd frontend && bun run security
	@echo "--- Tests ---"
	cd frontend && bun run test:coverage
	@echo "--- Contracts ---"
	$(MAKE) contracts-frontend
	@echo "--- Build ---"
	cd frontend && bun run build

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
