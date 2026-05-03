# Synergi Harness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set up monorepo scaffolding with backpressure tooling so `make dev`, `make check`, and `make test` work from day one.

**Architecture:** Monorepo with `backend/` (Python/uv) and `frontend/` (TypeScript/Bun). Unified Makefile for commands. Pre-commit hooks enforce quality gates. GitHub Actions runs CI.

**Tech Stack:** Python 3.12, uv, FastAPI, Ruff, Pyright, pytest | TypeScript, Bun, Vite, React 19, Biome, Vitest, Storybook

---

## File Structure

```
synergi/
├── Makefile
├── .pre-commit-config.yaml
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── backend/
│   ├── pyproject.toml
│   ├── src/
│   │   └── synergi/
│   │       ├── __init__.py
│   │       └── main.py
│   └── tests/
│       ├── __init__.py
│       └── test_health.py
│
├── frontend/
│   ├── package.json
│   ├── biome.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── src/
│   │   ├── main.tsx
│   │   └── app.tsx
│   ├── .storybook/
│   │   ├── main.ts
│   │   └── preview.ts
│   └── src/
│       └── components/
│           └── ui/
│               ├── button.tsx
│               └── button.stories.tsx
│
└── docs/
    └── superpowers/
        ├── specs/
        └── plans/
```

---

## Task 1: Backend Project Setup

**Files:**
- Create: `backend/pyproject.toml`
- Create: `backend/src/synergi/__init__.py`

- [ ] **Step 1: Create backend directory structure**

```bash
mkdir -p backend/src/synergi backend/tests
```

- [ ] **Step 2: Create pyproject.toml with all dependencies**

Create `backend/pyproject.toml`:

```toml
[project]
name = "synergi"
version = "0.1.0"
description = "Agent-friendly issue tracker"
requires-python = ">=3.12"
dependencies = [
    "fastapi>=0.115",
    "uvicorn[standard]>=0.32",
    "pydantic>=2.10",
    "pydantic-settings>=2.6",
    "sqlalchemy>=2.0",
    "alembic>=1.14",
    "typer>=0.15",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.3",
    "pytest-asyncio>=0.24",
    "hypothesis>=6.120",
    "httpx>=0.28",
    "ruff>=0.8",
    "pyright>=1.1",
]

[project.scripts]
syn = "synergi.cli.main:app"

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.ruff]
line-length = 88
target-version = "py312"

[tool.ruff.lint]
select = ["E", "W", "F", "I", "B", "C4", "UP", "S", "C901"]
ignore = []

[tool.ruff.lint.mccabe]
max-complexity = 10

[tool.ruff.lint.per-file-ignores]
"tests/**" = ["S101"]

[tool.pyright]
pythonVersion = "3.12"
typeCheckingMode = "strict"
venvPath = "."
venv = ".venv"

[tool.pytest.ini_options]
testpaths = ["tests"]
asyncio_mode = "auto"
```

- [ ] **Step 3: Create package init file**

Create `backend/src/synergi/__init__.py`:

```python
"""Synergi: Agent-friendly issue tracker."""

__version__ = "0.1.0"
```

- [ ] **Step 4: Install dependencies with uv**

```bash
cd backend && uv sync --dev
```

Expected: Creates `.venv/` directory, installs all dependencies.

- [ ] **Step 5: Verify installation**

```bash
cd backend && uv run python -c "import fastapi; print(fastapi.__version__)"
```

Expected: Prints FastAPI version (e.g., `0.115.0`)

- [ ] **Step 6: Commit**

```bash
git add backend/pyproject.toml backend/src/synergi/__init__.py
git commit -m "feat(backend): initialize uv project with dependencies"
```

---

## Task 2: Backend FastAPI Skeleton

**Files:**
- Create: `backend/src/synergi/main.py`
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/test_health.py`

- [ ] **Step 1: Write failing health check test**

Create `backend/tests/__init__.py`:

```python
"""Synergi test suite."""
```

Create `backend/tests/test_health.py`:

```python
from httpx import ASGITransport, AsyncClient
import pytest

from synergi.main import app


@pytest.mark.asyncio
async def test_health_returns_ok():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/health")
    
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && uv run pytest tests/test_health.py -v
```

Expected: FAIL with `ModuleNotFoundError: No module named 'synergi.main'` or similar.

- [ ] **Step 3: Create minimal FastAPI app**

Create `backend/src/synergi/main.py`:

```python
from fastapi import FastAPI

app = FastAPI(
    title="Synergi",
    description="Agent-friendly issue tracker",
    version="0.1.0",
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd backend && uv run pytest tests/test_health.py -v
```

Expected: PASS

- [ ] **Step 5: Verify dev server starts**

```bash
cd backend && uv run uvicorn synergi.main:app --reload &
sleep 2 && curl http://localhost:8000/health && kill %1
```

Expected: `{"status":"ok"}`

- [ ] **Step 6: Commit**

```bash
git add backend/src/synergi/main.py backend/tests/
git commit -m "feat(backend): add FastAPI app with health endpoint"
```

---

## Task 3: Backend Linting and Type Checking

**Files:**
- Modify: `backend/src/synergi/main.py` (verify passes checks)

- [ ] **Step 1: Run Ruff check**

```bash
cd backend && uv run ruff check src/ tests/
```

Expected: No errors (or auto-fixable only).

- [ ] **Step 2: Run Ruff format**

```bash
cd backend && uv run ruff format src/ tests/
```

Expected: Files formatted (or "X files left unchanged").

- [ ] **Step 3: Run Pyright**

```bash
cd backend && uv run pyright src/
```

Expected: "0 errors, 0 warnings, 0 informations"

- [ ] **Step 4: Commit if any formatting changes**

```bash
git add -A && git diff --cached --quiet || git commit -m "style(backend): apply ruff formatting"
```

---

## Task 4: Frontend Project Setup

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`

- [ ] **Step 1: Create frontend directory**

```bash
mkdir -p frontend/src
```

- [ ] **Step 2: Create package.json**

Create `frontend/package.json`:

```json
{
  "name": "synergi-frontend",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "check": "biome check src/",
    "check:fix": "biome check --write src/",
    "test": "vitest run",
    "test:watch": "vitest",
    "storybook": "storybook dev -p 6006",
    "build-storybook": "storybook build"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@tanstack/react-query": "^5.62.0",
    "@tanstack/react-router": "^1.93.0",
    "xstate": "^5.19.0",
    "@xstate/react": "^4.1.0",
    "@radix-ui/react-dialog": "^1.1.0",
    "@radix-ui/react-dropdown-menu": "^2.1.0",
    "@radix-ui/react-select": "^2.1.0",
    "@radix-ui/react-tooltip": "^1.1.0",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@biomejs/biome": "^1.9.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.7.0",
    "vite": "^6.0.0",
    "vitest": "^2.1.0",
    "@storybook/react": "^8.4.0",
    "@storybook/react-vite": "^8.4.0",
    "@storybook/addon-essentials": "^8.4.0",
    "storybook": "^8.4.0"
  }
}
```

- [ ] **Step 3: Create tsconfig.json**

Create `frontend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

- [ ] **Step 4: Create vite.config.ts**

Create `frontend/vite.config.ts`:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
```

- [ ] **Step 5: Create index.html**

Create `frontend/index.html`:

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Synergi</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Install dependencies with Bun**

```bash
cd frontend && bun install
```

Expected: Creates `node_modules/` and `bun.lockb`.

- [ ] **Step 7: Commit**

```bash
git add frontend/package.json frontend/tsconfig.json frontend/vite.config.ts frontend/index.html
git commit -m "feat(frontend): initialize Vite project with dependencies"
```

---

## Task 5: Frontend React Skeleton

**Files:**
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/app.tsx`
- Create: `frontend/src/index.css`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/postcss.config.js`

- [ ] **Step 1: Create Tailwind config**

Create `frontend/tailwind.config.ts`:

```typescript
import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [],
} satisfies Config;
```

Create `frontend/postcss.config.js`:

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 2: Create CSS entry point**

Create `frontend/src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 3: Create App component**

Create `frontend/src/app.tsx`:

```tsx
export function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Synergi</h1>
        <p className="text-gray-400">Agent-friendly issue tracker</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create main entry point**

Create `frontend/src/main.tsx`:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 5: Verify dev server starts**

```bash
cd frontend && bun run dev &
sleep 3 && curl -s http://localhost:3000 | grep -o "Synergi" && kill %1
```

Expected: Prints "Synergi"

- [ ] **Step 6: Commit**

```bash
git add frontend/src/ frontend/tailwind.config.ts frontend/postcss.config.js
git commit -m "feat(frontend): add React app skeleton with Tailwind"
```

---

## Task 6: Frontend Biome Setup

**Files:**
- Create: `frontend/biome.json`

- [ ] **Step 1: Create Biome config**

Create `frontend/biome.json`:

```json
{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "organizeImports": {
    "enabled": true
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "complexity": {
        "noExcessiveCognitiveComplexity": {
          "level": "error",
          "options": {
            "maxAllowedComplexity": 15
          }
        }
      },
      "security": {
        "recommended": true
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "double",
      "semicolons": "always"
    }
  }
}
```

- [ ] **Step 2: Run Biome check**

```bash
cd frontend && bun run check
```

Expected: No errors (or shows fixable issues).

- [ ] **Step 3: Run Biome fix**

```bash
cd frontend && bun run check:fix
```

Expected: Files formatted.

- [ ] **Step 4: Run TypeScript check**

```bash
cd frontend && bunx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/biome.json && git add -A
git diff --cached --quiet || git commit -m "feat(frontend): add Biome linting config"
```

---

## Task 7: Frontend Vitest Setup

**Files:**
- Create: `frontend/vitest.config.ts`
- Create: `frontend/src/lib/utils.ts`
- Create: `frontend/src/lib/utils.test.ts`

- [ ] **Step 1: Create Vitest config**

Create `frontend/vitest.config.ts`:

```typescript
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 2: Write a simple utility and test**

Create `frontend/src/lib/utils.ts`:

```typescript
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}
```

Create `frontend/src/lib/utils.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("joins class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("filters falsy values", () => {
    expect(cn("foo", false, null, undefined, "bar")).toBe("foo bar");
  });

  it("returns empty string for no inputs", () => {
    expect(cn()).toBe("");
  });
});
```

- [ ] **Step 3: Run tests to verify they pass**

```bash
cd frontend && bun run test
```

Expected: 3 tests pass.

- [ ] **Step 4: Commit**

```bash
git add frontend/vitest.config.ts frontend/src/lib/
git commit -m "feat(frontend): add Vitest with utility function"
```

---

## Task 8: Frontend Storybook Setup

**Files:**
- Create: `frontend/.storybook/main.ts`
- Create: `frontend/.storybook/preview.ts`
- Create: `frontend/src/components/ui/button.tsx`
- Create: `frontend/src/components/ui/button.stories.tsx`

- [ ] **Step 1: Create Storybook config**

```bash
mkdir -p frontend/.storybook frontend/src/components/ui
```

Create `frontend/.storybook/main.ts`:

```typescript
import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-essentials"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
};

export default config;
```

Create `frontend/.storybook/preview.ts`:

```typescript
import type { Preview } from "@storybook/react";
import "../src/index.css";

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: "dark",
      values: [
        { name: "dark", value: "#030712" },
        { name: "light", value: "#ffffff" },
      ],
    },
  },
};

export default preview;
```

- [ ] **Step 2: Create Button component**

Create `frontend/src/components/ui/button.tsx`:

```tsx
import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50",
          variant === "primary" &&
            "bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500",
          variant === "secondary" &&
            "bg-gray-800 text-gray-100 hover:bg-gray-700 focus-visible:ring-gray-500",
          variant === "ghost" &&
            "text-gray-300 hover:bg-gray-800 hover:text-gray-100",
          size === "sm" && "h-8 px-3 text-sm",
          size === "md" && "h-10 px-4 text-sm",
          size === "lg" && "h-12 px-6 text-base",
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
```

- [ ] **Step 3: Create Button stories**

Create `frontend/src/components/ui/button.stories.tsx`:

```tsx
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";

const meta: Meta<typeof Button> = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "ghost"],
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: {
    children: "Primary Button",
    variant: "primary",
  },
};

export const Secondary: Story = {
  args: {
    children: "Secondary Button",
    variant: "secondary",
  },
};

export const Ghost: Story = {
  args: {
    children: "Ghost Button",
    variant: "ghost",
  },
};

export const Small: Story = {
  args: {
    children: "Small Button",
    size: "sm",
  },
};

export const Large: Story = {
  args: {
    children: "Large Button",
    size: "lg",
  },
};

export const Disabled: Story = {
  args: {
    children: "Disabled Button",
    disabled: true,
  },
};
```

- [ ] **Step 4: Verify Storybook builds**

```bash
cd frontend && bun run build-storybook
```

Expected: Builds to `storybook-static/` without errors.

- [ ] **Step 5: Clean up build artifacts**

```bash
rm -rf frontend/storybook-static
```

- [ ] **Step 6: Commit**

```bash
git add frontend/.storybook/ frontend/src/components/
git commit -m "feat(frontend): add Storybook with Button component"
```

---

## Task 9: Makefile for Unified Commands

**Files:**
- Create: `Makefile`

- [ ] **Step 1: Create Makefile**

Create `Makefile`:

```makefile
.PHONY: setup dev dev-backend dev-frontend check lint types test clean

# ============================================================================
# Setup
# ============================================================================

setup: setup-backend setup-frontend setup-hooks

setup-backend:
	cd backend && uv sync --dev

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

check: lint types test
	@echo "All checks passed!"

lint: lint-backend lint-frontend

lint-backend:
	cd backend && uv run ruff check src/ tests/
	cd backend && uv run ruff format --check src/ tests/

lint-frontend:
	cd frontend && bun run check

types: types-backend types-frontend

types-backend:
	cd backend && uv run pyright src/

types-frontend:
	cd frontend && bunx tsc --noEmit

test: test-backend test-frontend

test-backend:
	cd backend && uv run pytest tests/ -v

test-frontend:
	cd frontend && bun run test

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
```

- [ ] **Step 2: Test make setup**

```bash
make setup-backend setup-frontend
```

Expected: Both install successfully.

- [ ] **Step 3: Test make check**

```bash
make check
```

Expected: All lint, types, and tests pass.

- [ ] **Step 4: Commit**

```bash
git add Makefile
git commit -m "feat: add unified Makefile with dev/check/test commands"
```

---

## Task 10: Pre-commit Hooks

**Files:**
- Modify: `.pre-commit-config.yaml`

- [ ] **Step 1: Update pre-commit config**

Replace `.pre-commit-config.yaml` with:

```yaml
repos:
  - repo: local
    hooks:
      # Backend - Ruff lint
      - id: ruff
        name: ruff lint
        entry: bash -c 'cd backend && uv run ruff check --fix "$@"' --
        language: system
        types: [python]
        pass_filenames: true

      # Backend - Ruff format
      - id: ruff-format
        name: ruff format
        entry: bash -c 'cd backend && uv run ruff format "$@"' --
        language: system
        types: [python]
        pass_filenames: true

      # Backend - Pyright
      - id: pyright
        name: pyright
        entry: bash -c 'cd backend && uv run pyright src/'
        language: system
        types: [python]
        pass_filenames: false

      # Frontend - Biome
      - id: biome
        name: biome
        entry: bash -c 'cd frontend && bun run check:fix'
        language: system
        types: [ts, tsx]
        pass_filenames: false

      # Frontend - TypeScript
      - id: tsc
        name: typescript
        entry: bash -c 'cd frontend && bunx tsc --noEmit'
        language: system
        types: [ts, tsx]
        pass_filenames: false
```

- [ ] **Step 2: Install pre-commit hooks**

```bash
pip install pre-commit  # or use pipx
pre-commit install
```

- [ ] **Step 3: Test pre-commit on all files**

```bash
pre-commit run --all-files
```

Expected: All hooks pass.

- [ ] **Step 4: Commit**

```bash
git add .pre-commit-config.yaml
git commit -m "feat: configure pre-commit hooks for backpressure"
```

---

## Task 11: GitHub Actions CI

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Create CI workflow**

```bash
mkdir -p .github/workflows
```

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend

    steps:
      - uses: actions/checkout@v4

      - name: Install uv
        uses: astral-sh/setup-uv@v4
        with:
          version: "latest"

      - name: Set up Python
        run: uv python install 3.12

      - name: Install dependencies
        run: uv sync --dev

      - name: Lint
        run: |
          uv run ruff check src/ tests/
          uv run ruff format --check src/ tests/

      - name: Type check
        run: uv run pyright src/

      - name: Test
        run: uv run pytest tests/ -v

  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend

    steps:
      - uses: actions/checkout@v4

      - name: Setup Bun
        uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest

      - name: Install dependencies
        run: bun install

      - name: Lint
        run: bun run check

      - name: Type check
        run: bunx tsc --noEmit

      - name: Test
        run: bun run test

      - name: Build
        run: bun run build
```

- [ ] **Step 2: Commit**

```bash
git add .github/
git commit -m "feat: add GitHub Actions CI workflow"
```

---

## Task 12: Final Verification

**Files:** None (verification only)

- [ ] **Step 1: Run full check**

```bash
make check
```

Expected: All checks pass.

- [ ] **Step 2: Test dev servers start**

```bash
# Start backend
cd backend && uv run uvicorn synergi.main:app --port 8000 &
BACKEND_PID=$!
sleep 2

# Start frontend  
cd frontend && bun run dev &
FRONTEND_PID=$!
sleep 3

# Verify both respond
curl -s http://localhost:8000/health | grep -q "ok" && echo "Backend: OK"
curl -s http://localhost:3000 | grep -q "Synergi" && echo "Frontend: OK"

# Cleanup
kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
```

Expected: Both "Backend: OK" and "Frontend: OK" printed.

- [ ] **Step 3: Verify Storybook works**

```bash
cd frontend && bun run storybook &
sleep 5
curl -s http://localhost:6006 | grep -q "Storybook" && echo "Storybook: OK"
kill %1 2>/dev/null
```

Expected: "Storybook: OK"

- [ ] **Step 4: Run pre-commit on all files**

```bash
pre-commit run --all-files
```

Expected: All hooks pass.

- [ ] **Step 5: Create summary commit**

```bash
git add -A
git diff --cached --quiet || git commit -m "chore: final harness verification"
```

---

## Summary

After completing all tasks, you will have:

| Command | What it does |
|---------|--------------|
| `make setup` | Install all dependencies |
| `make dev` | Start backend (8000) and frontend (3000) |
| `make check` | Run all lint, type, and test checks |
| `make fix` | Auto-fix lint issues |
| `make test` | Run all tests |
| `bun run storybook` | Start Storybook (6006) |
| `git commit` | Pre-commit hooks run automatically |

Backpressure is active from day one:
- **Real-time:** Pyright LSP (backend), TypeScript LSP (frontend)
- **Post-edit:** Ruff, Biome (via editor integration)
- **Pre-commit:** Ruff, Pyright, Biome, tsc
- **CI:** Full check on every PR
