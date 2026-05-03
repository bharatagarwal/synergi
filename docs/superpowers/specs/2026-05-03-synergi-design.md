# Synergi: Design Specification

A performant, agent-friendly Jira replacement for small teams.

## Problem Statement

Jira is slow, complex, and has unreliable authentication for coding agents. Synergi is a focused issue tracker with:

- Fast performance (local-first capable)
- Simple UI (Kanban board, filtering, no bloat)
- First-class CLI for agent integration (no auth required)
- Backpressure tooling for code quality

## Team Context

- Team of 8: EIR, TL, FE, BE, APM, UI/UX, QA, Social Media Manager
- Mix of technical and non-technical users
- Simple Kanban workflow: Todo → In Progress → Done
- Continuous flow with light weekly cadence

---

## Architectural Tradeoff Analysis (ATAM)

When architectural conflicts arise, apply these principles in precedence order. This is an adapted form of CMU's Architecture Tradeoff Analysis Method (ATAM).

### Backend Principles (Python)

| Precedence | Principle | Meaning |
|------------|-----------|---------|
| 1 | **Simple vs Easy** | Choose simple (few intertwined concepts) over easy (familiar, convenient). Explicit over magic. |
| 2 | **Functional Core, Imperative Shell** | Pure business logic at center, I/O and effects at edges. |
| 3 | **Deep Modules** | Simple interfaces hiding complex implementations. |

### Frontend Principles (TypeScript/React)

| Precedence | Principle | Meaning |
|------------|-----------|---------|
| 1 | **Simple vs Easy** | Explicit over magic. XState over useState. Composition over "batteries included." |
| 2 | **Render Logic vs Effect Logic** | Components are pure: `(state) → JSX`. Effects live at boundaries: XState actors, Query mutations. |
| 3 | **Deep Components, Shallow Props** | 3-5 props max, complexity hidden inside. |
| 4 | **Accessibility as Architecture** | A11y is a constraint, not a feature. If it can't be accessible, the design is wrong. |

### Applying ATAM

When facing a design decision, work through the principles in order:

1. Which option is **simpler** (not easier)?
2. Does one option keep **pure logic separate from effects**?
3. Does one option create a **deeper abstraction** with simpler interface?
4. (Frontend) Is one option **more accessible by design**?

The first principle that clearly favors one option wins.

---

## System Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                         SYNERGI                                │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────┐    HTTP/JSON     ┌──────────────────────┐   │
│  │   Frontend   │◀────────────────▶│      Backend         │   │
│  │  (React SPA) │                  │     (FastAPI)        │   │
│  └──────────────┘                  └──────────┬───────────┘   │
│         │                                     │               │
│         │ Storybook                           │               │
│         │ (component dev)                     ▼               │
│                                    ┌──────────────────────┐   │
│  ┌──────────────┐                  │     Database         │   │
│  │     CLI      │─────────────────▶│  SQLite (local) or   │   │
│  │   (Python)   │  direct import   │  PostgreSQL (server) │   │
│  └──────────────┘                  └──────────────────────┘   │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### Technology Choices

| Component | Technology | Rationale |
|-----------|------------|-----------|
| Frontend | Vite + React 19 | Fast builds, latest React |
| UI Primitives | Radix UI | Accessible primitives, custom styling |
| Styling | Tailwind CSS | Utility-first, no CSS files |
| Client State | XState (all state) | Explicit, inspectable, agent-readable |
| Server State | TanStack Query | Caching, background refetch |
| Routing | TanStack Router | Type-safe, URL as state |
| Backend | FastAPI + Pydantic v2 | Auto OpenAPI, async, type-safe |
| Database | SQLAlchemy + SQLite/PostgreSQL | Swappable via connection string |
| CLI | Typer | Shares models with backend |
| Python Tooling | uv | Fast package management, Astral ecosystem (pairs with Ruff) |
| Frontend Tooling | Vite + Bun | Fast dev server, fast package manager |

### Why SPA?

- Internal tool, no SEO needed
- Heavy interactivity (drag-drop, filtering)
- Simpler than SSR for this use case
- TanStack Start available as upgrade path if needed

### Why Radix from Scratch (not shadcn/Hero UI)?

- Full design control (avoid "everything looks the same")
- UI/UX team member can define custom design system
- Simpler mental model for agents: just Radix + Tailwind
- ~10-15 components total (Button, Card, Dialog, Input, Select, DropdownMenu, Tooltip, etc.)

---

## Data Model

```
┌─────────────────────────────────────────────────────────────┐
│                         Issue                                │
├─────────────────────────────────────────────────────────────┤
│ id: UUID (primary key)                                      │
│ key: str (e.g., "SYN-42") — auto-generated                  │
│ title: str                                                  │
│ description: str (Markdown with images + code blocks)       │
│ status: enum (todo, in_progress, done)                      │
│ priority: enum (p0, p1, p2)                                 │
│ assignee_id: UUID | null → User                             │
│ created_by_id: UUID → User                                  │
│ created_at: datetime                                        │
│ updated_at: datetime                                        │
└─────────────────────────────────────────────────────────────┘
          │
          │ 1:many
          ▼
┌─────────────────────────────────────────────────────────────┐
│                        Comment                               │
├─────────────────────────────────────────────────────────────┤
│ id: UUID                                                    │
│ issue_id: UUID → Issue                                      │
│ author_id: UUID → User                                      │
│ body: str (Markdown)                                        │
│ created_at: datetime                                        │
│ updated_at: datetime                                        │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                         Link                                 │
├─────────────────────────────────────────────────────────────┤
│ id: UUID                                                    │
│ issue_id: UUID → Issue                                      │
│ url: str                                                    │
│ label: str | null (e.g., "PR", "Design", "Docs")            │
│ created_at: datetime                                        │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                         User                                 │
├─────────────────────────────────────────────────────────────┤
│ id: UUID                                                    │
│ name: str                                                   │
│ email: str (unique)                                         │
│ role: str (e.g., "EIR", "TL", "FE", "BE", etc.)            │
│ created_at: datetime                                        │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                     ActivityLog                              │
├─────────────────────────────────────────────────────────────┤
│ id: UUID                                                    │
│ issue_id: UUID → Issue                                      │
│ actor_id: UUID → User                                       │
│ action: enum (created, status_changed, assigned, etc.)      │
│ old_value: str | null                                       │
│ new_value: str | null                                       │
│ created_at: datetime                                        │
└─────────────────────────────────────────────────────────────┘
```

**Notes:**

- `key` (SYN-42) auto-generated from project prefix + sequence
- ActivityLog provides activity feed without reconstructing from diffs
- No labels/tags initially (YAGNI)
- Images in Markdown as URLs

---

## Backend Design

### Directory Structure

```
backend/
├── src/synergi/
│   ├── __init__.py
│   ├── main.py              # FastAPI app entry
│   ├── config.py            # Settings via pydantic-settings
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── base.py          # SQLAlchemy base, common mixins
│   │   ├── issue.py         # Issue, Comment, Link, ActivityLog
│   │   └── user.py          # User
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── issue.py         # Pydantic schemas
│   │   └── user.py
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── router.py        # Main router
│   │   ├── issues.py        # /issues endpoints
│   │   ├── users.py         # /users endpoints
│   │   └── deps.py          # Dependencies
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── database.py      # Engine, session factory
│   │   └── keys.py          # Issue key generation
│   │
│   └── cli/
│       ├── __init__.py
│       ├── main.py          # Typer app entry
│       ├── issues.py        # syn issue create, list, update
│       └── users.py
│
├── tests/
├── pyproject.toml
└── alembic/                 # Database migrations
```

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/issues` | List issues (filter by status, assignee, priority) |
| POST | `/issues` | Create issue |
| GET | `/issues/{key}` | Get issue by key (SYN-42) |
| PATCH | `/issues/{key}` | Update issue |
| DELETE | `/issues/{key}` | Delete issue |
| GET | `/issues/{key}/comments` | List comments |
| POST | `/issues/{key}/comments` | Add comment |
| GET | `/issues/{key}/activity` | Get activity log |
| POST | `/issues/{key}/links` | Add link |
| GET | `/users` | List users |
| GET | `/users/{id}` | Get user |

### CLI Commands

```bash
syn issue list --status todo --assignee me
syn issue create --title "Fix bug" --priority p0
syn issue update SYN-42 --status done
syn issue comment SYN-42 "Fixed in commit abc123"
syn issue link SYN-42 --url "https://github.com/..." --label PR
```

---

## Frontend Design

### Directory Structure

```
frontend/
├── src/
│   ├── main.tsx
│   ├── app.tsx
│   │
│   ├── routes/
│   │   ├── __root.tsx
│   │   ├── index.tsx            # Board view
│   │   ├── issues/
│   │   │   └── $key.tsx         # Issue detail
│   │   └── settings.tsx
│   │
│   ├── components/
│   │   ├── ui/                  # Radix + Tailwind primitives
│   │   │   ├── button.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   └── tooltip.tsx
│   │   │
│   │   ├── board/
│   │   │   ├── board.tsx
│   │   │   ├── column.tsx
│   │   │   └── card.tsx
│   │   │
│   │   ├── issue/
│   │   │   ├── issue-detail.tsx
│   │   │   ├── issue-form.tsx
│   │   │   ├── comment-list.tsx
│   │   │   └── activity-log.tsx
│   │   │
│   │   └── filters/
│   │       └── filter-bar.tsx
│   │
│   ├── machines/                # ALL client state
│   │   ├── index.ts
│   │   ├── board.machine.ts
│   │   ├── issue-form.machine.ts
│   │   ├── comment-form.machine.ts
│   │   └── ui/
│   │       ├── sidebar.machine.ts
│   │       ├── dialog.machine.ts
│   │       └── dropdown.machine.ts
│   │
│   ├── api/
│   │   ├── client.ts
│   │   ├── issues.ts            # TanStack Query hooks
│   │   └── users.ts
│   │
│   ├── schemas/
│   │   └── index.ts             # Zod schemas
│   │
│   └── lib/
│       └── utils.ts
│
├── stories/                     # Storybook
├── index.html
├── vite.config.ts
├── tailwind.config.ts
└── package.json
```

### State Management Rules

| Question | Answer |
|----------|--------|
| Data from server? | TanStack Query |
| URL state? | TanStack Router |
| Everything else? | XState |
| Hover/focus? | CSS (`:hover`, `:focus-visible`) |

No useState. One answer per state type.

### XState Patterns

```typescript
// Reusable dialog machine
export const createDialogMachine = (id: string) => createMachine({
  id,
  initial: 'closed',
  states: {
    closed: { on: { OPEN: 'open' } },
    open: { on: { CLOSE: 'closed' } }
  }
});

// Form machine with context
export const issueFormMachine = createMachine({
  id: 'issueForm',
  context: {
    title: '',
    description: '',
    priority: 'p1' as Priority,
    errors: {} as Record<string, string>,
  },
  initial: 'editing',
  states: {
    editing: {
      on: {
        SET_FIELD: { actions: 'setField' },
        SUBMIT: { guard: 'isValid', target: 'submitting' },
      }
    },
    submitting: {
      invoke: {
        src: 'submitIssue',
        onDone: 'success',
        onError: { target: 'editing', actions: 'setErrors' },
      }
    },
    success: { type: 'final' }
  }
});

// Board drag-drop machine
export const boardMachine = createMachine({
  id: 'board',
  context: {
    draggedIssueKey: null as string | null,
    dropTargetStatus: null as Status | null,
  },
  initial: 'idle',
  states: {
    idle: {
      on: { DRAG_START: { target: 'dragging', actions: 'setDraggedIssue' } }
    },
    dragging: {
      on: {
        DRAG_OVER: { actions: 'setDropTarget' },
        DROP: { target: 'idle', actions: ['moveIssue', 'clearDrag'] },
        CANCEL: { target: 'idle', actions: 'clearDrag' }
      }
    }
  }
});
```

---

## Backpressure Tooling

Layered feedback for code quality, matching the backpressure philosophy.

### Backend (Python)

| Layer | Tool | Trigger | Purpose |
|-------|------|---------|---------|
| Real-time | basedbasedpyright (LSP) | Editor | Type errors instant |
| Post-edit | Ruff | Hook | Lint + format |
| Pre-commit | Ruff, basedbasedpyright, Radon, Bandit, Semgrep | git commit | Block bad code |
| On-demand | Hypothesis, CrossHair | CI | Deep verification |

### CrossHair Contracts (Required)

All domain functions must have contracts (preconditions/postconditions) verified by CrossHair. Contracts document invariants and enable symbolic execution to find edge cases Hypothesis might miss.

```python
# Example contract pattern
def compute_something(x: int, y: int) -> int:
    """
    Compute result with verified contracts.

    pre: x >= 0
    pre: y > 0
    post: __return__ >= 0
    """
    ...
```

Domain functions without contracts fail the quality gate.

### Frontend (TypeScript)

| Layer | Tool | Trigger | Purpose |
|-------|------|---------|---------|
| Real-time | TypeScript (LSP) | Editor | Type errors instant |
| Post-edit | Biome | Hook | Lint + format |
| Pre-commit | Biome, codopsy-ts | git commit | Block complexity |
| On-demand | fast-check, crap4ts | CI | Property tests |

### Configuration

```toml
# backend/pyproject.toml
[tool.ruff]
line-length = 88
target-version = "py312"

[tool.ruff.lint]
select = ["E", "W", "F", "I", "B", "C4", "UP", "S", "C901"]

[tool.ruff.lint.mccabe]
max-complexity = 10

[tool.basedpyright]
typeCheckingMode = "strict"
```

```json
// frontend/biome.json
{
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "complexity": {
        "noExcessiveCognitiveComplexity": {
          "level": "error",
          "options": { "maxAllowedComplexity": 15 }
        }
      }
    }
  }
}
```

### Pre-commit Config

```yaml
# .pre-commit-config.yaml
repos:
  - repo: local
    hooks:
      # Backend
      - id: ruff
        name: ruff
        entry: ruff check --fix
        language: system
        types: [python]

      - id: ruff-format
        name: ruff format
        entry: ruff format
        language: system
        types: [python]

      - id: basedpyright
        name: basedpyright
        entry: basedpyright
        language: system
        types: [python]

      - id: radon
        name: radon complexity
        entry: radon cc backend/src -s -n C --total-average
        language: system
        pass_filenames: false

      # Frontend
      - id: biome
        name: biome
        entry: biome check --write
        language: system
        types: [ts, tsx]

      - id: codopsy
        name: codopsy complexity
        entry: codopsy-ts --max-complexity 10 --max-cognitive-complexity 15 --fail-on-error
        language: system
        types: [ts, tsx]

      - id: tsc
        name: typescript
        entry: tsc --noEmit
        language: system
        pass_filenames: false
```

### Agent-Friendly Additions

- **XState Inspector** — agents query current state via devtools
- **OpenAPI spec** — agents read `/openapi.json` for available actions
- **Storybook** — named, reproducible component states
- **codopsy baseline** — complexity warnings for agents

---

## Monorepo Structure

```
synergi/
├── backend/
│   ├── src/synergi/
│   ├── tests/
│   ├── alembic/
│   └── pyproject.toml
│
├── frontend/
│   ├── src/
│   ├── stories/
│   ├── package.json
│   ├── biome.json
│   ├── vite.config.ts
│   └── tailwind.config.ts
│
├── docs/
│   └── superpowers/specs/
│
├── .pre-commit-config.yaml
├── .github/workflows/
└── README.md
```

---

## Out of Scope (YAGNI)

- Labels/tags
- Due dates
- Estimates/story points
- Sprint management
- Authentication (trusted local network for now)
- Real-time collaboration (can add WebSockets later)
- File uploads (images as external URLs)

---

## Success Criteria

1. **Performance** — Board loads in <500ms, issue operations feel instant
2. **Simplicity** — Non-technical team members can use it without training
3. **Agent Integration** — CLI can create, update, query issues without auth
4. **Code Quality** — Backpressure tooling catches issues before commit
