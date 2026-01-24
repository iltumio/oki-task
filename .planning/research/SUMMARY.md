# Project Research Summary

**Project:** oki-task
**Domain:** AI coding assistant task automation
**Researched:** 2025-01-24
**Confidence:** HIGH

---

## Executive Summary

Building a batch task execution plugin for AI coding assistants (Claude Code and Crush/OpenCode) is achievable with a **shared core + platform adapters** architecture. Both platforms have converged on the Model Context Protocol (MCP) for extensibility and support similar patterns: custom slash commands, subagent delegation, and lifecycle hooks. This architectural alignment enables oki-task to implement ~80% of logic once and adapt ~20% per platform.

The critical insight from research is that **fresh context per task is non-negotiable**. Context accumulation across tasks causes quality degradation—later tasks fail more often, the LLM "forgets" conventions, and cross-contamination leads to bugs. This requirement shapes the entire architecture: spawn new agent instances per task/group, track state externally (not in conversation memory), and persist Q&A across context boundaries.

The key risks are: (1) **rollback granularity**—rolling back Task 3 of 5 without corrupting Tasks 1-2 requires per-task file tracking, not git-commit-level rollback; (2) **platform abstraction leakage**—assuming similarity equals identity leads to subtle bugs; (3) **question deadlocks**—clarification questions must persist across fresh contexts and be batched to avoid user fatigue. Mitigation: design for surgical rollback from day one, test on both platforms continuously, and externalize Q&A state.

---

## Key Findings

### Recommended Stack

| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **TypeScript 5.6+** | Core logic | Type safety essential for complex orchestration; both platforms support Node.js |
| **Node.js 22 LTS** | Runtime | Long-term support, native ES modules, fast CLI startup |
| **@modelcontextprotocol/sdk** | MCP server | Official SDK; tools work on both Claude Code and Crush |
| **@anthropic-ai/claude-agent-sdk** | Orchestration (Claude) | Programmatic agent spawning, session management—exactly what oki-task needs |
| **simple-git** | Git operations | Rollback functionality, per-task change tracking |
| **zod** | Schema validation | Official MCP recommendation, TypeScript-first |

**Cross-platform strategy:**
- Core logic: Pure TypeScript, no platform dependencies
- MCP server: Single implementation, works everywhere
- Entry points: Platform-specific command files (`.claude/commands/`, `.crush/commands/`)
- Orchestration: Agent SDK for Claude Code, subagent tool for Crush

### Expected Features

**Table Stakes (Must Have for MVP):**
- Task list input from file (markdown/YAML)
- Sequential execution with per-task fresh context
- Git commit per task (enables rollback)
- Per-task status reporting (success/failure/skipped)
- Dry run mode
- Final summary report
- Graceful interruption handling

**Should Have (v1.x):**
- Task grouping analyzer (AI groups related tasks)
- Stop-and-ask for unclear tasks (with external Q&A persistence)
- Surgical rollback on failure (per-task, not per-group)
- Task dependencies (simple `depends_on` syntax)
- Cost estimation before execution

**Defer to v2+:**
- Parallel task execution
- Task templates with variables
- Web UI dashboard
- Multi-model routing
- Issue tracker integration

### Architecture Approach

```
User → /oki-task → Command Router → Task Parser → Analyzer Agent → Orchestrator
                                                        ↓
                                              Platform Adapter
                                            (Claude or Crush)
                                                        ↓
                                              Subagent per Task
                                                        ↓
                                    State Manager ← Rollback Manager
```

**Major Components:**
| Component | Responsibility |
|-----------|---------------|
| **Task Parser** | Extract tasks from markdown, validate, preview |
| **Analyzer Agent** | Group related tasks (conservative—default to no grouping) |
| **Orchestrator** | State machine: PARSING → ANALYZING → CONFIRMING → EXECUTING → SUMMARIZING |
| **Platform Adapter** | Abstract Claude Code vs Crush differences |
| **State Manager** | Per-task status, file modifications, Q&A answers—persisted to disk |
| **Rollback Manager** | Per-task file tracking, surgical revert without corrupting other tasks |

**Key Pattern:** Subagent delegation with fresh context per task prevents context rot. State lives externally (JSON/disk), not in conversation.

### Critical Pitfalls

| # | Pitfall | Impact | Prevention |
|---|---------|--------|------------|
| 1 | **Context Accumulation Death Spiral** | Later tasks fail more, quality degrades | Fresh context per task mandatory; limit groups to 3-5 tasks max |
| 2 | **Partial Rollback Corruption** | Rollback Task 3 corrupts Tasks 1-2 | Track file modifications per-task; use file-level restore, not git reset |
| 3 | **Blocking Question Deadlock** | Stuck in clarification loops, questions lost on context reset | Persist Q&A externally; batch questions; set limits (2 clarifications, then proceed) |
| 4 | **Task Grouping Over-Intelligence** | Complex groups defeat isolation purpose | Default to no grouping; strict criteria (same file AND same concern); user override |
| 5 | **State Loss on Crash** | Progress lost, partial changes abandoned | Persist state after every task completion; append-only journal; startup recovery |

---

## Implications for Roadmap

### Suggested Phase Structure

**Phase 1: Core Infrastructure**
- Types (Task, TaskGroup, State interfaces)
- Task parser (markdown extraction with validation)
- State manager (disk persistence, crash recovery)
- Platform adapter interface

*Rationale:* Everything depends on these types and state persistence. No execution without state tracking.

*Features delivered:* Task parsing, dry run preview
*Pitfalls addressed:* Ambiguous task parsing (#7), State loss on crash (#6)
*Research flag:* Standard patterns—no additional research needed

---

**Phase 2: Platform Adapters**
- Claude Code adapter (Agent SDK integration)
- Crush adapter (subagent tool, SDK client)
- Cross-platform test harness

*Rationale:* Need working adapters before building orchestrator. Test on both platforms from day one.

*Features delivered:* Single-task execution on both platforms
*Pitfalls addressed:* Platform abstraction leakage (#5), Permission model mismatch (#10)
*Research flag:* May need `/gsd-research-phase`—Crush SDK patterns less documented

---

**Phase 3: Task Execution Engine**
- Orchestrator (state machine, execution loop)
- Fresh context per task (subagent spawning)
- Per-task file tracking
- Surgical rollback mechanism
- Retry logic with failure classification

*Rationale:* Core execution logic depends on working adapters. Rollback design must be per-task, not per-group.

*Features delivered:* Sequential execution, git commit per task, rollback on failure, basic error handling
*Pitfalls addressed:* Context accumulation (#1), Partial rollback corruption (#2), Retry storm (#9)
*Research flag:* Standard patterns—implement Anthropic's subagent guidance

---

**Phase 4: Intelligence Layer**
- Analyzer agent (task grouping with conservative defaults)
- Question handler (external Q&A state, batching)
- Summary generator (structured, progressive disclosure)

*Rationale:* Agent prompts can be iterated once execution flow works. Q&A must persist across contexts.

*Features delivered:* Task grouping, stop-and-ask, final summary report
*Pitfalls addressed:* Task grouping over-intelligence (#4), Blocking question deadlock (#3), Summary overload (#8)
*Research flag:* May need prompt iteration—grouping heuristics need tuning

---

**Phase 5: Command Interface**
- `/oki-task` slash command (both platforms)
- Interactive mode (paste input flow)
- Progress display
- Dry run mode

*Rationale:* UX polish after core functionality is solid.

*Features delivered:* CLI interface, progress indication, dry run mode
*Pitfalls addressed:* None critical—UX refinement
*Research flag:* Standard patterns

---

### Phase Ordering Rationale

1. **Infrastructure first** because state persistence prevents data loss and enables all later features
2. **Platform adapters before orchestrator** because execution logic needs real platform integration to test
3. **Execution engine before intelligence** because analyzer/questions are enhancements to a working execution flow
4. **Command interface last** because UX polish happens after core works

This ordering ensures each phase delivers testable value and critical pitfalls are addressed early (state persistence in Phase 1, rollback in Phase 3).

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| **Stack** | HIGH | Based on official Anthropic docs, MCP SDK, Claude Agent SDK documentation |
| **Features** | HIGH | Competitive analysis of Claude Code, Aider, Crush; clear gap analysis |
| **Architecture** | HIGH | Both platforms documented; BMAD orchestrator pattern as reference |
| **Pitfalls** | HIGH | Anthropic "Building Effective Agents" guidance, OpenCode docs, distributed systems wisdom |

### Gaps to Address

1. **Crush SDK specifics** — Less documented than Claude Code; may discover differences during Phase 2
2. **Grouping heuristics** — Conservative defaults clear, but optimal group criteria need real-world tuning
3. **Cost estimation accuracy** — Token estimation before execution is approximation; needs calibration
4. **Question batching UX** — Unclear optimal batch size; needs user testing

---

## Sources

**Official Documentation (HIGH confidence):**
- Claude Code Settings: https://docs.anthropic.com/en/docs/claude-code/settings
- Claude Code Subagents: https://docs.anthropic.com/en/docs/claude-code/sub-agents
- Claude Agent SDK: https://docs.anthropic.com/en/docs/agent-sdk/overview
- MCP Server Quickstart: https://modelcontextprotocol.io/quickstart/server
- Aider Scripting: https://aider.chat/docs/scripting.html
- Crush GitHub: https://github.com/charmbracelet/crush

**Anthropic Research (HIGH confidence):**
- "Building Effective Agents" (Dec 2024): https://www.anthropic.com/research/building-effective-agents
- "Claude Code Best Practices" (Apr 2025): https://www.anthropic.com/engineering/claude-code-best-practices

**Repository Analysis (MEDIUM confidence):**
- Claude Code GitHub: https://github.com/anthropics/claude-code
- OpenCode (archived): https://github.com/opencode-ai/opencode

---

## Ready for Requirements

This summary provides:
- Clear technology decisions for roadmapper
- 5-phase structure with rationale
- Research flags for phases needing deeper investigation
- Honest confidence assessment with identified gaps

**Next step:** Requirements definition using this research as foundation.
