# Requirements: oki-task

**Defined:** 2025-01-24
**Core Value:** Execute multiple small tasks without manual intervention while maintaining single-task quality

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Installation

- [x] **INSTALL-01**: User can run installer CLI to set up oki-task on Claude Code and/or Crush

### Task Input

- [x] **INPUT-01**: User can provide task list via markdown file (`/oki-task tasks.md`)
- [x] **INPUT-02**: User can paste task list interactively (`/oki-task init`)
- [x] **INPUT-03**: User sees parsed tasks preview before execution begins
- [x] **INPUT-04**: Plugin accepts YAML or JSON structured task formats

### Execution

- [ ] **EXEC-01**: Tasks execute sequentially in order
- [ ] **EXEC-02**: Each task (or task group) runs with fresh context
- [ ] **EXEC-03**: User sees progress indicator (task N of M)
- [ ] **EXEC-04**: Ctrl+C gracefully stops execution without corruption
- [ ] **EXEC-05**: Analyzer agent groups related tasks automatically
- [ ] **EXEC-06**: Related tasks within a group share context
- [ ] **EXEC-07**: Failed tasks are retried with modified context

### Error Handling

- [ ] **ERR-01**: Clear error reporting shows what went wrong per task
- [ ] **ERR-02**: Failed task changes are surgically rolled back (not entire group)
- [ ] **ERR-03**: Failures are classified as retriable vs non-retriable
- [ ] **ERR-04**: Tasks are marked as completed/failed/skipped

### User Interaction

- [ ] **UX-01**: Final summary report shows what was accomplished
- [ ] **UX-02**: Plugin stops and asks when task is unclear or underspecified
- [ ] **UX-03**: Q&A answers persist across context resets
- [ ] **UX-04**: Related questions are batched (not asked one at a time)

### Platform Support

- [x] **PLAT-01**: Plugin works on Claude Code
- [x] **PLAT-02**: Plugin works on Crush/opencode
- [x] **PLAT-03**: Shared core with thin platform adapters
- [x] **PLAT-04**: Same slash commands on both platforms

### Publishing

- [ ] **PUBLISH-01**: Package can be published to npm registry via CLI command

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Task Input

- **INPUT-05**: Parse multiple formats (numbered lists, bullets, checkboxes automatically)

### Execution

- **EXEC-08**: Git commit per completed task (explicit checkpoints)
- **EXEC-09**: Cost estimation before execution begins

### Error Handling

- **ERR-05**: User can choose continue or stop on failure (configurable)
- **ERR-06**: Exponential backoff on retries

### User Interaction

- **UX-05**: Dry run mode (preview without executing)
- **UX-06**: Interactive review mode (approve each task before execution)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Issue tracker integration | ClickUp/Jira/GitHub Issues adds complexity; manual paste sufficient for v1 |
| Parallel task execution | Complex coordination, error handling; sequential covers most cases |
| Web UI dashboard | CLI-first; validate demand before building UI |
| Multi-model routing | Over-engineering for v1; use platform defaults |
| Automatic task generation | Scope creep; focus on task execution, not task authoring |
| Real-time collaboration | Single-user batch execution is the focus |
| Full autonomy mode | Risks runaway costs and compounding errors |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INSTALL-01 | Phase 1 | Complete |
| INPUT-01 | Phase 2 | Complete |
| INPUT-02 | Phase 2 | Complete |
| INPUT-03 | Phase 2 | Complete |
| INPUT-04 | Phase 2 | Complete |
| EXEC-01 | Phase 4 | Complete |
| EXEC-02 | Phase 4 | Complete |
| EXEC-03 | Phase 4 | Complete |
| EXEC-04 | Phase 4 | Complete |
| EXEC-05 | Phase 5 | Complete |
| EXEC-06 | Phase 5 | Complete |
| EXEC-07 | Phase 4 | Complete |
| ERR-01 | Phase 4 | Complete |
| ERR-02 | Phase 4 | Complete |
| ERR-03 | Phase 4 | Complete |
| ERR-04 | Phase 4 | Complete |
| UX-01 | Phase 6 | Complete |
| UX-02 | Phase 5 | Complete |
| UX-03 | Phase 5 | Complete |
| UX-04 | Phase 5 | Complete |
| PLAT-01 | Phase 3 | Complete |
| PLAT-02 | Phase 3 | Complete |
| PLAT-03 | Phase 3 | Complete |
| PLAT-04 | Phase 3 | Complete |
| PUBLISH-01 | Phase 7 | Pending |

**Coverage:**
- v1 requirements: 25 total
- Mapped to phases: 25
- Unmapped: 0 ✓

---
*Requirements defined: 2025-01-24*
*Last updated: 2025-01-24 after initial definition*
