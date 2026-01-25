# Roadmap: oki-task

**Created:** 2025-01-24
**Phases:** 7
**Requirements:** 25 mapped

## Overview

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|------------------|
| 1 | Setup & Installation | Developers can easily install oki-task on their preferred platform | INSTALL-01 | 4 |
| 2 | Core Infrastructure | Users can parse and preview task lists with persistent state | INPUT-01, INPUT-02, INPUT-03, INPUT-04 | 4 |
| 3 | Platform Adapters | Plugin runs on both Claude Code and Crush with identical commands | PLAT-01, PLAT-02, PLAT-03, PLAT-04 | 4 |
| 4 | Task Execution Engine | Tasks execute sequentially with fresh context and surgical rollback | EXEC-01, EXEC-02, EXEC-03, EXEC-04, EXEC-07, ERR-01, ERR-02, ERR-03, ERR-04 | 5 |
| 5 | Intelligence Layer | Related tasks are grouped and unclear tasks trigger stop-and-ask | EXEC-05, EXEC-06, UX-02, UX-03, UX-04 | 4 |
| 6 | Summary & Polish | Users receive clear summary and have confident completion experience | UX-01 | 3 |
| 7 | Publishing Pipeline | Package is published to npm with automated quality gates | PUBLISH-01 | 3 |

---

## Phases

### Phase 1: Setup & Installation

**Goal:** Developers can easily install oki-task on their preferred platform

**Requirements:**
- INSTALL-01: User can run installer CLI to set up oki-task on Claude Code and/or Crush

**Success Criteria:**
1. User runs `npx oki-task install` and selects Claude Code, Crush, or both
2. Installer creates necessary command files in correct locations
3. After install, `/oki-task` command is immediately available
4. Installer handles existing installations gracefully (update vs fresh install)

**Dependencies:** None (foundation phase)

---

### Phase 2: Core Infrastructure

**Goal:** Users can parse and preview task lists with persistent state

**Plans:** 3 plans

Plans:
- [x] 02-01-PLAN.md — Types, format detection, and parsers (markdown/YAML/JSON)
- [x] 02-02-PLAN.md — State persistence and preview display
- [x] 02-03-PLAN.md — CLI integration (file command and init command)

**Requirements:**
- INPUT-01: User can provide task list via markdown file (`/oki-task tasks.md`)
- INPUT-02: User can paste task list interactively (`/oki-task init`)
- INPUT-03: User sees parsed tasks preview before execution begins
- INPUT-04: Plugin accepts YAML or JSON structured task formats

**Success Criteria:**
1. User runs `/oki-task tasks.md` and sees a numbered preview of parsed tasks
2. User runs `/oki-task init`, pastes a task list, and sees the same preview
3. YAML and JSON task files parse correctly with proper task extraction
4. State persists to disk—crash recovery restores task list and status

**Dependencies:** Phase 1 (needs installer to set up platform)

---

### Phase 3: Platform Adapters

**Goal:** Plugin runs on both Claude Code and Crush with identical commands

**Plans:** 3 plans

Plans:
- [ ] 03-01-PLAN.md — MCP server with list_tasks, get_status, test tools
- [ ] 03-02-PLAN.md — Slash command templates and platform-specific MCP config
- [ ] 03-03-PLAN.md — Integration tests and end-to-end verification

**Requirements:**
- PLAT-01: Plugin works on Claude Code
- PLAT-02: Plugin works on Crush/opencode
- PLAT-03: Shared core with thin platform adapters
- PLAT-04: Same slash commands on both platforms

**Success Criteria:**
1. `/oki-task` command is available in Claude Code and executes a simple task
2. `/oki-task` command is available in Crush and executes the same simple task
3. Core business logic runs identically—only entry points differ
4. Task execution output format is consistent across both platforms

**Dependencies:** Phase 2 (needs task parser and state management)

---

### Phase 4: Task Execution Engine

**Goal:** Tasks execute sequentially with fresh context and surgical rollback

**Requirements:**
- EXEC-01: Tasks execute sequentially in order
- EXEC-02: Each task (or task group) runs with fresh context
- EXEC-03: User sees progress indicator (task N of M)
- EXEC-04: Ctrl+C gracefully stops execution without corruption
- EXEC-07: Failed tasks are retried with modified context
- ERR-01: Clear error reporting shows what went wrong per task
- ERR-02: Failed task changes are surgically rolled back (not entire group)
- ERR-03: Failures are classified as retriable vs non-retriable
- ERR-04: Tasks are marked as completed/failed/skipped

**Success Criteria:**
1. User sees "Task 2 of 5" progress and each task runs in fresh context (no context bleed)
2. User presses Ctrl+C mid-execution—state is saved, no file corruption, can resume
3. Task failure triggers surgical rollback of only that task's changes; other tasks unaffected
4. Retriable failures are retried with modified prompt; non-retriable are marked skipped
5. After execution, user can see per-task status: completed, failed, skipped with reasons

**Dependencies:** Phase 3 (needs working platform adapters for subagent spawning)

---

### Phase 5: Intelligence Layer

**Goal:** Related tasks are grouped and unclear tasks trigger stop-and-ask

**Requirements:**
- EXEC-05: Analyzer agent groups related tasks automatically
- EXEC-06: Related tasks within a group share context
- UX-02: Plugin stops and asks when task is unclear or underspecified
- UX-03: Q&A answers persist across context resets
- UX-04: Related questions are batched (not asked one at a time)

**Success Criteria:**
1. Analyzer groups related tasks (e.g., "add field to User model" + "update User tests") into single group
2. Grouped tasks execute with shared context—later tasks in group can reference earlier work
3. When task is ambiguous, execution pauses and user sees clarifying question
4. User's answers persist—if context resets, the answer is still available to subsequent tasks

**Dependencies:** Phase 4 (needs working execution engine to enhance)

---

### Phase 6: Summary & Polish

**Goal:** Users receive clear summary and have confident completion experience

**Requirements:**
- UX-01: Final summary report shows what was accomplished

**Success Criteria:**
1. After all tasks complete, user sees summary: N completed, M failed, K skipped
2. Summary includes per-task outcomes with file changes and error messages
3. Summary is actionable—failed tasks show what to do next (retry, fix manually, etc.)

**Dependencies:** Phase 5 (needs full execution flow to summarize)

---

### Phase 7: Publishing Pipeline

**Goal:** Package is published to npm with automated quality gates

**Plans:** 1 plan

Plans:
- [ ] 07-01-PLAN.md — Enhance version scripts and publish to npm

**Requirements:**
- PUBLISH-01: Package can be published to npm registry via CLI command

**Success Criteria:**
1. `npm publish` succeeds and package is available on npmjs.com
2. Pre-publish checks run (build, test, lint) before any publish
3. Version is bumped appropriately (patch/minor/major)
4. Package includes only necessary files (dist, README, LICENSE)

**Dependencies:** Phase 6 (package should be feature-complete before publishing)

---

## Requirement Coverage

| Category | Requirements | Phase |
|----------|--------------|-------|
| Installation | INSTALL-01 | Phase 1 |
| Task Input | INPUT-01, INPUT-02, INPUT-03, INPUT-04 | Phase 2 |
| Platform Support | PLAT-01, PLAT-02, PLAT-03, PLAT-04 | Phase 3 |
| Execution | EXEC-01, EXEC-02, EXEC-03, EXEC-04, EXEC-07 | Phase 4 |
| Error Handling | ERR-01, ERR-02, ERR-03, ERR-04 | Phase 4 |
| Execution (Intelligence) | EXEC-05, EXEC-06 | Phase 5 |
| User Interaction (Q&A) | UX-02, UX-03, UX-04 | Phase 5 |
| User Interaction (Summary) | UX-01 | Phase 6 |
| Publishing | PUBLISH-01 | Phase 7 |

**Validation:** All 25 requirements mapped ✓

| Requirement | Phase |
|-------------|-------|
| INSTALL-01 | Phase 1 |
| INPUT-01 | Phase 2 |
| INPUT-02 | Phase 2 |
| INPUT-03 | Phase 2 |
| INPUT-04 | Phase 2 |
| EXEC-01 | Phase 4 |
| EXEC-02 | Phase 4 |
| EXEC-03 | Phase 4 |
| EXEC-04 | Phase 4 |
| EXEC-05 | Phase 5 |
| EXEC-06 | Phase 5 |
| EXEC-07 | Phase 4 |
| ERR-01 | Phase 4 |
| ERR-02 | Phase 4 |
| ERR-03 | Phase 4 |
| ERR-04 | Phase 4 |
| UX-01 | Phase 6 |
| UX-02 | Phase 5 |
| UX-03 | Phase 5 |
| UX-04 | Phase 5 |
| PLAT-01 | Phase 3 |
| PLAT-02 | Phase 3 |
| PLAT-03 | Phase 3 |
| PLAT-04 | Phase 3 |
| PUBLISH-01 | Phase 7 |

---

## Progress

| Phase | Status | Progress |
|-------|--------|----------|
| 1 - Setup & Installation | Complete | 100% |
| 2 - Core Infrastructure | Complete | 100% |
| 3 - Platform Adapters | Complete | 100% |
| 4 - Task Execution Engine | Complete | 100% |
| 5 - Intelligence Layer | Complete | 100% |
| 6 - Summary & Polish | Complete | 100% |
| 7 - Publishing Pipeline | Pending | 0% |

---

*Roadmap created: 2025-01-24*
*Last updated: 2025-01-24*
