# Synergi Features Implementation Plan

> **For agentic workers:** Execute tasks sequentially. Backpressure tools are the quality gate.

**Goal:** Implement full Synergi functionality: data models, REST API, CLI, and React frontend with Kanban board.

**Architecture:** FastAPI backend with SQLAlchemy models, Typer CLI, React SPA with XState + TanStack.

---

## Phase 1: Backend Data Layer

### Task 1: Database Models

**Files:**
- Create: `backend/src/synergi/models/base.py`
- Create: `backend/src/synergi/models/user.py`
- Create: `backend/src/synergi/models/issue.py`
- Create: `backend/src/synergi/models/__init__.py`

### Task 2: Pydantic Schemas

**Files:**
- Create: `backend/src/synergi/schemas/user.py`
- Create: `backend/src/synergi/schemas/issue.py`
- Create: `backend/src/synergi/schemas/__init__.py`

### Task 3: Database Setup

**Files:**
- Create: `backend/src/synergi/core/database.py`
- Create: `backend/src/synergi/core/config.py`
- Create: `backend/src/synergi/core/__init__.py`

### Task 4: Alembic Migrations

**Files:**
- Create: `backend/alembic.ini`
- Create: `backend/alembic/env.py`
- Create: `backend/alembic/versions/001_initial.py`

---

## Phase 2: Backend API

### Task 5: API Dependencies

**Files:**
- Create: `backend/src/synergi/api/deps.py`

### Task 6: Users API

**Files:**
- Create: `backend/src/synergi/api/users.py`
- Create: `backend/tests/test_users.py`

### Task 7: Issues API

**Files:**
- Create: `backend/src/synergi/api/issues.py`
- Create: `backend/tests/test_issues.py`

### Task 8: Comments API

**Files:**
- Create: `backend/src/synergi/api/comments.py`

### Task 9: API Router

**Files:**
- Create: `backend/src/synergi/api/router.py`
- Modify: `backend/src/synergi/main.py`

---

## Phase 3: CLI

### Task 10: CLI Structure

**Files:**
- Create: `backend/src/synergi/cli/__init__.py`
- Create: `backend/src/synergi/cli/main.py`

### Task 11: Issue Commands

**Files:**
- Create: `backend/src/synergi/cli/issues.py`

### Task 12: User Commands

**Files:**
- Create: `backend/src/synergi/cli/users.py`

---

## Phase 4: Frontend Core

### Task 13: API Client

**Files:**
- Create: `frontend/src/api/client.ts`
- Create: `frontend/src/api/issues.ts`
- Create: `frontend/src/api/users.ts`

### Task 14: Zod Schemas

**Files:**
- Create: `frontend/src/schemas/issue.ts`
- Create: `frontend/src/schemas/user.ts`
- Create: `frontend/src/schemas/index.ts`

### Task 15: XState Machines

**Files:**
- Create: `frontend/src/machines/board.machine.ts`
- Create: `frontend/src/machines/issue-form.machine.ts`

### Task 16: TanStack Router Setup

**Files:**
- Create: `frontend/src/routes/__root.tsx`
- Create: `frontend/src/routes/index.tsx`
- Create: `frontend/src/routes/issues/$key.tsx`
- Modify: `frontend/src/main.tsx`

---

## Phase 5: Frontend Components

### Task 17: UI Components

**Files:**
- Create: `frontend/src/components/ui/input.tsx`
- Create: `frontend/src/components/ui/select.tsx`
- Create: `frontend/src/components/ui/dialog.tsx`
- Create: `frontend/src/components/ui/dropdown-menu.tsx`

### Task 18: Board Components

**Files:**
- Create: `frontend/src/components/board/board.tsx`
- Create: `frontend/src/components/board/column.tsx`
- Create: `frontend/src/components/board/card.tsx`

### Task 19: Issue Components

**Files:**
- Create: `frontend/src/components/issue/issue-detail.tsx`
- Create: `frontend/src/components/issue/issue-form.tsx`
- Create: `frontend/src/components/issue/comment-list.tsx`

### Task 20: Filter Components

**Files:**
- Create: `frontend/src/components/filters/filter-bar.tsx`

---

## Phase 6: Integration

### Task 21: Connect Frontend to Backend

### Task 22: Final Verification
