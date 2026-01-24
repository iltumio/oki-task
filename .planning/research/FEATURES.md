# Feature Research: Task Automation for AI Coding Assistants

**Domain:** AI coding assistant task automation / batch execution plugins
**Researched:** 2026-01-24
**Confidence:** HIGH (based on analysis of Claude Code, OpenCode/Crush, Aider official documentation and repositories)

## Executive Summary

Task automation in AI coding assistants is an emerging but underserved space. Current tools (Claude Code, Aider, Crush) focus on **single-task, single-session** interaction patterns. Batch execution of multiple related tasks is typically achieved through:

1. **Manual scripting** (shell loops with `-p` flag)
2. **Session continuity** (`--continue`, `--resume`)
3. **Custom commands** (`.claude/commands/`, `.opencode/commands/`)

**oki-task's opportunity:** Fill the gap between "one task at a time" and "fully autonomous agent" by providing structured multi-task orchestration with human checkpoints.

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features that batch execution systems must have. Missing any = users won't adopt.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Task list input** | Core function - must accept multiple tasks somehow | Low | File (markdown, YAML, JSON) or paste. Claude Code uses `--message-file`, Aider uses `-f MESSAGE_FILE` |
| **Sequential execution** | Tasks often have dependencies | Low | Basic queue processing |
| **Per-task status reporting** | Users need to know what succeeded/failed | Low | Success/failure/skipped for each task |
| **Session persistence** | Resume if interrupted | Medium | Claude Code stores sessions in local DB. Aider uses git commits for state |
| **Git integration** | Development work lives in git | Medium | Auto-commit per task or per batch. All major tools have this |
| **Error reporting** | Must know what went wrong | Low | Display error output, stack traces |
| **Graceful interruption** | Ctrl+C should be safe | Medium | Save progress, don't corrupt state |
| **Dry run mode** | Preview what would happen | Low | Aider has `--dry-run`. Essential for trust |
| **Progress indication** | Long-running batches need visibility | Low | Current task N of M, elapsed time |
| **Final summary** | What was accomplished overall | Low | Count of successes, failures, changes made |

### Differentiators (Competitive Advantage)

Features that distinguish oki-task from manual scripting or basic wrappers.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Task grouping/analysis** | Intelligently batch related tasks for shared context | High | Your "analyzer agent" concept. No tool does this well today |
| **Fresh context per task** | Prevent context pollution across unrelated tasks | Medium | Claude Code's `--no-session-persistence` exists but is manual |
| **Stop and ask** | Pause for human input on ambiguous tasks | Medium | Claude Code has permission prompts, but not task-level questioning |
| **Retry with rollback** | Git-based recovery from failed tasks | High | `git reset --hard` to checkpoint, but coordinated across tasks is novel |
| **Task dependency detection** | Infer that task B needs task A's output | High | No tool does this. Would analyze task descriptions |
| **Parallel execution** | Run independent tasks concurrently | High | Aider has multi-file in one request, but not multi-task parallel |
| **Cost estimation** | Predict API spend before starting | Medium | Aider tracks tokens. Could estimate based on task complexity |
| **Task templates** | Reusable patterns for common workflows | Medium | Claude Code has custom commands. Extend to task batches |
| **Interactive review mode** | Pause after each task for approval | Low | Exists in tools as permission modes, novel at task level |
| **Smart context injection** | Add relevant files based on task content | High | Aider's repo-map does this per-session. Per-task would be novel |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem useful but create more problems than they solve.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Full autonomy (no checkpoints)** | "Just do everything" | Runaway costs, wrong direction compounding, security risks | Use `--yolo` mode as opt-in per-task, default to checkpoints |
| **Shared context across all tasks** | "It should remember everything" | Context window exhaustion, cross-contamination, confusion | Fresh context by default, explicit `--share-context` flag for grouped tasks |
| **Automatic conflict resolution** | "Just fix merge conflicts" | AI may make wrong choices in subtle conflicts | Flag conflicts, present choices, ask human |
| **Persist unfinished task state** | "Resume exactly where I was" | Complex state management, stale context, version drift | Git commit checkpoints, re-run failed tasks |
| **Complex dependency DAGs** | "Support arbitrary task graphs" | Over-engineering, UI complexity, rare use case | Simple sequential + optional grouping covers 95% of cases |
| **Real-time collaboration** | "Multiple users on same batch" | Conflict hell, coordination overhead | Out of scope for v1. Single-user batch execution |
| **Automatic task generation** | "Generate the task list for me" | Scope creep, hallucinated tasks, user loses control | Separate concern - task authoring vs task execution |
| **File locking during execution** | "Prevent editing during batch" | Disrupts workflow, false sense of safety | Warn on concurrent changes, don't prevent |

---

## Feature Dependencies

```
                    ┌─────────────────┐
                    │  Task List      │
                    │  Input          │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Task Parser    │◄───── Supports: file, paste, stdin
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
    ┌─────────▼─────┐ ┌──────▼──────┐ ┌─────▼─────────┐
    │  Analyzer     │ │  Validator  │ │  Cost         │
    │  (Grouping)   │ │  (Syntax)   │ │  Estimator    │
    └───────┬───────┘ └──────┬──────┘ └───────────────┘
            │                │
            └────────┬───────┘
                     │
            ┌────────▼────────┐
            │  Execution      │◄───── Requires: Git integration
            │  Engine         │       Requires: AI client (opencode/claude)
            └────────┬────────┘
                     │
       ┌─────────────┼─────────────┐
       │             │             │
┌──────▼──────┐ ┌────▼────┐ ┌──────▼──────┐
│  Per-Task   │ │  Git    │ │  Error      │
│  Context    │ │  Commit │ │  Handler    │
└─────────────┘ └─────────┘ └─────────────┘
                     │
            ┌────────▼────────┐
            │  Stop-and-Ask   │◄───── Requires: User interaction
            │  Handler        │
            └────────┬────────┘
                     │
            ┌────────▼────────┐
            │  Rollback       │◄───── Requires: Git checkpoints
            │  Manager        │
            └────────┬────────┘
                     │
            ┌────────▼────────┐
            │  Summary        │
            │  Generator      │
            └─────────────────┘
```

**Critical Path:**
1. Task Input → Parser → Execution Engine → Summary (MVP)
2. Add Analyzer for task grouping (v1.1)
3. Add Stop-and-Ask + Rollback for robustness (v1.2)
4. Add Cost Estimation + Templates (v2)

---

## MVP Definition

### Launch With (v1.0)

Essential features for a usable product:

- [x] **Task list from file** — Accept markdown/YAML file with task list. This is the core input mechanism.
- [x] **Sequential execution** — Process tasks one at a time in order. Simple, predictable.
- [x] **Per-task fresh context** — Start each task with clean context (configurable). Prevents cross-contamination.
- [x] **Git commit per task** — Checkpoint each completed task. Enables rollback.
- [x] **Basic error handling** — Report failures clearly. Option to stop or continue on error.
- [x] **Final summary** — Report what was done: N tasks, M succeeded, K failed, files changed.
- [x] **Dry run mode** — Show what would be executed without doing it.
- [x] **CLI interface** — `oki-task run tasks.md` or similar.

### Add After Validation (v1.x)

Features to add once core is proven:

- [ ] **Task grouping analyzer** — AI analyzes task list and groups related tasks. Trigger: Users have 10+ tasks frequently.
- [ ] **Stop-and-ask for unclear tasks** — Pause execution for human input. Trigger: Users report AI making wrong assumptions.
- [ ] **Rollback on failure** — Auto-revert to last checkpoint on task failure. Trigger: Users manually running `git reset` frequently.
- [ ] **Task dependencies** — Simple `depends_on: task-1` syntax. Trigger: Users manually reordering tasks.
- [ ] **Cost estimation** — Estimate tokens/cost before running. Trigger: Users surprised by API bills.
- [ ] **Interactive mode** — Approve each task before execution. Trigger: Users want more control.

### Future Consideration (v2+)

Features to consider for major version:

- [ ] **Parallel task execution** — Run independent tasks concurrently. Why defer: Complex coordination, error handling, UI challenges.
- [ ] **Task templates** — Reusable task patterns with variables. Why defer: Need to understand usage patterns first.
- [ ] **Web UI dashboard** — Visual progress, task management. Why defer: CLI-first, validate demand.
- [ ] **Multi-model routing** — Route tasks to appropriate models. Why defer: Over-engineering for v1.
- [ ] **Integration with issue trackers** — Pull tasks from GitHub Issues. Why defer: Many tracker types, complex auth.

---

## Feature Matrix: oki-task vs Existing Options

| Feature | Claude Code Manual | Aider Scripting | oki-task (Proposed) |
|---------|-------------------|-----------------|---------------------|
| Multi-task execution | Shell loop with `-p` | Shell loop with `-m` | Native batch support |
| Task grouping | Manual | Manual | AI-powered analyzer |
| Fresh context per task | `--no-session-persistence` | Default behavior | Configurable default |
| Stop and ask | Permission prompts only | None | Task-level questioning |
| Rollback on failure | Manual `git reset` | Manual `git reset` | Automated |
| Dependency handling | Manual ordering | Manual ordering | Inferred + explicit |
| Progress tracking | None | None | Real-time progress |
| Cost tracking | None | Token counting | Estimation + actual |
| Dry run | Not available | `--dry-run` | Yes |
| Task persistence | Session resume | Git history | Task queue state |

---

## Competitive Analysis

### Claude Code (Anthropic)

**Strengths:**
- Rich CLI with many flags (`--continue`, `--resume`, `--output-format`)
- Permission modes (plan, normal, auto-accept)
- Session management with naming
- Agent SDK for programmatic use
- Custom commands in `.claude/commands/`

**Gaps oki-task can fill:**
- No native batch execution (must script with loops)
- No task-level analysis or grouping
- No coordinated rollback across multiple operations
- No cost estimation before execution

### Aider

**Strengths:**
- Python scripting API
- `--message` and `--message-file` for automation
- `--yes` for auto-confirmation
- Excellent git integration (auto-commits)
- Token tracking per session

**Gaps oki-task can fill:**
- No task orchestration layer
- No task grouping or analysis
- Shell scripting required for batch operations
- No pause-and-ask functionality

### Crush (Charmbracelet)

**Strengths:**
- Beautiful TUI
- Multi-model support with mid-session switching
- MCP integration
- Session-based workflow
- LSP-enhanced context

**Gaps oki-task can fill:**
- Interactive single-task focus
- No batch execution mode
- No scripting API documented
- No task queue management

---

## Sources

### HIGH Confidence (Official Documentation)

- Claude Code documentation: https://code.claude.com/docs/en/overview
- Claude Code CLI reference: https://code.claude.com/docs/en/cli-reference
- Claude Code headless mode: https://code.claude.com/docs/en/headless
- Claude Code workflows: https://code.claude.com/docs/en/common-workflows
- Aider usage docs: https://aider.chat/docs/usage.html
- Aider scripting docs: https://aider.chat/docs/scripting.html
- Crush GitHub: https://github.com/charmbracelet/crush (formerly OpenCode)

### MEDIUM Confidence (Repository Analysis)

- Claude Code GitHub: https://github.com/anthropics/claude-code (60.2k stars)
- OpenCode GitHub: https://github.com/opencode-ai/opencode (archived, now Crush)
- Aider GitHub: https://github.com/Aider-AI/aider (40k stars)

### Research Date

January 24, 2026 - All sources verified current as of research date.
