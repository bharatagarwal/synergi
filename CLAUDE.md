# Synergi Project Guidelines

## Before Starting Any Implementation

**STOP.** Before writing code, verify:
1. You have read the relevant section of the design spec
2. You know which quality gates apply (see Backpressure section)
3. You will run gates after EACH task, not just at phase end

**Definition of Done:** `make done-backend` passes. Nothing else counts.

## Architecture

Design spec: `docs/superpowers/specs/2026-05-03-synergi-design.md`

### ATAM Checkpoints (Required)

Before completing any major phase, evaluate against ATAM principles:

**Backend (in precedence order):**
1. Simple vs Easy — Explicit over magic, few intertwined concepts
2. Functional Core, Imperative Shell — Pure logic at center, I/O at edges
3. Deep Modules — Simple interfaces hiding complexity

**Frontend (in precedence order):**
1. Simple vs Easy — XState over useState, composition over batteries-included
2. Render Logic vs Effect Logic — Components pure, effects at boundaries
3. Deep Components, Shallow Props — 3-5 props max
4. Accessibility as Architecture — A11y is a constraint, not a feature

Do not proceed to next phase if principles are violated. Refactor first.

## Code Quality Rules

**No type hacks.** Never use `# type: ignore`, `cast()`, or `Any` to silence type errors. Fix the actual type issue. If a library's types are wrong, create a proper wrapper or protocol.

Enforced by pyright: `enableTypeIgnoreComments = false` in pyproject.toml — type: ignore comments are errors, not workarounds.

## Backpressure

All code must pass before commit:
- Backend: `make lint-backend types-backend security-backend complexity-backend test-backend`
- Frontend: `make lint-frontend types-frontend test-frontend`

**Tests are not optional.** A phase is not complete until:
- Domain logic has property-based tests (Hypothesis) and CrossHair contracts
- Services have integration tests covering happy path + error cases
- CLI has integration tests using Typer's CliRunner
- Coverage target: 80%+ for domain/services/CLI, 70%+ for routers

Run `make done-backend` to verify all gates pass. This is the only valid "done" check.

## Workflow: Gates After Every Task

Do NOT batch verification to the end of a phase. After each task:

```bash
make lint-backend types-backend test-backend
```

If any gate fails, fix before proceeding. This catches issues early when they're cheap to fix.

For phase completion, run the full verification:

```bash
make done-backend  # All gates + coverage + contracts
```

## Structure

- Backend: FastAPI + SQLAlchemy + Typer CLI
- Frontend: Vite + React + XState + TanStack (Query, Router) + Radix UI
- No useState — use XState for all client state
- CLI and API share service layer (no code duplication)
