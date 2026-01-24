# oki-task

## What This Is

A plugin for opencode and Claude Code that executes a batch of development tasks automatically. Developers paste or attach a list of small fixes (from ClickUp, notes, team messages), and the plugin works through them one-by-one without requiring manual re-prompting between tasks.

## Core Value

Execute multiple small tasks without manual intervention while maintaining the quality of single-task execution (no context rot, no forgotten tasks).

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Accept task list via file (`/oki-task tasks.md`) or interactive paste (`/oki-task init`)
- [ ] Parse and display task list for confirmation
- [ ] Analyzer agent groups related tasks and suggests execution order
- [ ] Execute tasks with fresh context (per task or per group)
- [ ] Related task groups share context for efficiency
- [ ] Stop and ask clarifying questions when task is ambiguous or underspecified
- [ ] Resume execution after receiving clarification
- [ ] Auto-progress to next task on success
- [ ] Retry failed tasks multiple times before giving up
- [ ] Rollback code changes on task failure (only that task, not the group)
- [ ] Mark tasks as completed/failed with status tracking
- [ ] Generate final summary for developer review
- [ ] Support both opencode and Claude Code platforms

### Out of Scope

- [ ] Direct integration with ClickUp/Jira/external tools — manual paste/file is sufficient for v1
- [ ] Approval step between tasks — developer reviews at the end
- [ ] Auto-commit per task — changes reviewed in batch

## Context

The problem: developers have tasks scattered across tools (ClickUp, Slack, notes). Currently they copy-paste each task into the AI assistant one at a time. Batching multiple tasks in a single prompt causes:
- Context rot (quality degrades as conversation grows)
- Reduced accuracy on later tasks
- Forgotten tasks that need re-prompting

The solution: a task queue that runs each task (or related task group) with fresh context, handles ambiguity by asking questions, and provides a final summary for review.

opencode and Claude Code share similar architecture (slash commands, agent spawning, tool access), making a shared core with thin platform adapters feasible.

## Constraints

- **Platform compatibility**: Must work on both opencode and Claude Code from v1
- **Isolation**: Each task (or task group) must run with fresh context to avoid rot
- **Rollback granularity**: Failed task rollback must not affect other tasks in a group

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Fresh context per task/group | Prevents context rot that degrades quality | — Pending |
| Blocking questions model | Stop-ask-resume rather than skip or guess | — Pending |
| Analyzer groups related tasks | Efficiency gain from shared context on related changes | — Pending |
| Rollback only failed task | Preserves successful work even in grouped execution | — Pending |
| Support both platforms v1 | User needs this for both tools immediately | — Pending |

---
*Last updated: 2025-01-24 after initialization*
