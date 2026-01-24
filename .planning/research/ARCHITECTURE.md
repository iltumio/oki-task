# Architecture Research

**Domain:** AI coding assistant plugin (multi-agent orchestration)
**Researched:** 2025-01-24
**Confidence:** HIGH

## Executive Summary

Both opencode and Claude Code share remarkably similar architectures for multi-agent orchestration. They use a **primary agent + subagent model** where the main agent can delegate tasks to specialized subagents that run in isolated contexts. Both platforms support:

- Custom slash commands (via markdown files)
- Plugin/hook systems for extending behavior
- Session management with fresh context per task
- Tool permission controls
- Event-driven lifecycle hooks

This architectural similarity means oki-task can implement a **shared core with thin platform adapters** rather than duplicating logic.

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        oki-task Plugin                           │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐ │
│  │  Command Router  │  │  Task Parser     │  │ State Manager │ │
│  │  /oki-task       │  │  (file/paste)    │  │ (persistence) │ │
│  └────────┬─────────┘  └────────┬─────────┘  └───────┬───────┘ │
│           │                     │                     │         │
│           ▼                     ▼                     ▼         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Orchestrator Core                      │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │  │
│  │  │  Analyzer   │  │  Executor   │  │ Question/Answer │   │  │
│  │  │  (grouping) │  │  (dispatch) │  │     Handler     │   │  │
│  │  └─────────────┘  └─────────────┘  └─────────────────┘   │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   Platform Adapter                        │  │
│  │  ┌─────────────────┐         ┌─────────────────┐         │  │
│  │  │ OpenCode Adapter│         │ Claude Adapter  │         │  │
│  │  │ - SDK client    │         │ - Hook system   │         │  │
│  │  │ - session API   │         │ - subagent API  │         │  │
│  │  │ - plugin events │         │ - settings.json │         │  │
│  │  └─────────────────┘         └─────────────────┘         │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|---------------|----------------------|
| **Command Router** | Entry point for `/oki-task` commands | Slash command definition in `.opencode/commands/` or `.claude/commands/` |
| **Task Parser** | Parse task list from file or pasted content | Markdown parser + task extraction logic |
| **Analyzer Agent** | Group related tasks, suggest execution order | Subagent with specific prompt for task analysis |
| **Executor Orchestrator** | Dispatch tasks to execution agents, manage flow | State machine managing task queue |
| **Task Executor** | Execute individual task with fresh context | Subagent invocation per task/group |
| **Question Handler** | Block and prompt for clarification when needed | Hook into permission/prompt system |
| **State Manager** | Track completed/failed/pending, enable rollback | Persistent state file + git stash/diff tracking |
| **Platform Adapter** | Abstract platform differences | Interface with platform-specific implementations |

## Recommended Project Structure

```
src/
├── core/
│   ├── types.ts              # Shared types (Task, TaskGroup, State)
│   ├── parser.ts             # Task list parsing from markdown
│   ├── analyzer.ts           # Task grouping and ordering logic
│   ├── orchestrator.ts       # Main execution loop
│   ├── state.ts              # State persistence and tracking
│   └── rollback.ts           # Git-based rollback mechanism
│
├── adapters/
│   ├── types.ts              # Platform adapter interface
│   ├── opencode/
│   │   ├── adapter.ts        # OpenCode SDK implementation
│   │   ├── commands.ts       # Slash command registration
│   │   └── subagent.ts       # Subagent spawning via SDK
│   │
│   └── claude/
│       ├── adapter.ts        # Claude Code implementation
│       ├── hooks.ts          # Hook-based integration
│       └── subagent.ts       # Task tool invocation
│
├── agents/
│   ├── analyzer.md           # Analyzer agent definition
│   ├── executor.md           # Task executor agent definition
│   └── prompts/
│       └── task-prompt.ts    # Dynamic prompt generation
│
└── index.ts                  # Plugin entry point
```

## Architectural Patterns

### Pattern 1: Subagent Delegation

**What:** The main agent delegates specific work to subagents that run in isolated context windows.

**When to use:** When you need fresh context per task (prevents context rot), when tasks are independent or can be grouped.

**Both platforms support this:**
- **OpenCode:** Primary agents + subagents via Task tool, `@mention` for manual invocation
- **Claude Code:** Task tool for subagent spawning, foreground/background execution

**Implementation approach:**
```typescript
// Both platforms support subagent invocation
interface TaskExecution {
  agentId: string;           // Subagent identifier
  prompt: string;            // Task-specific instructions
  tools: string[];           // Tool access control
  onComplete: () => void;    // Callback when done
}
```

### Pattern 2: Event-Driven Hooks

**What:** Lifecycle hooks that fire at specific points (session start, tool use, stop, etc.)

**When to use:** For validation, logging, custom behavior injection, and flow control.

**Both platforms support hooks:**
- **OpenCode:** Plugin events (`tool.execute.before`, `session.idle`, etc.)
- **Claude Code:** Hooks (`PreToolUse`, `PostToolUse`, `Stop`, etc.)

**For oki-task:**
- Use `PostToolUse` hooks to detect task completion
- Use `Stop` hooks to control whether to continue to next task
- Use `SubagentStop` to capture task results

### Pattern 3: Session-Based Context Isolation

**What:** Each task or task group runs in its own session/subagent with fresh context.

**When to use:** To prevent context rot from accumulating over multiple tasks.

**Implementation:**
```typescript
// Create new session per task group
async function executeTaskGroup(group: TaskGroup): Promise<TaskResult> {
  const session = await adapter.createSession({
    prompt: buildGroupPrompt(group),
    tools: getRequiredTools(group),
  });
  
  return await adapter.runUntilComplete(session);
}
```

### Pattern 4: State Machine for Task Queue

**What:** A state machine managing the task queue lifecycle.

**When to use:** For complex flows with multiple states (pending, running, paused, failed, completed).

**States:**
```
IDLE → PARSING → ANALYZING → CONFIRMING → EXECUTING → SUMMARIZING → COMPLETE
                                ↓                ↑
                          ASKING_QUESTION ───────┘
                                ↓
                            ROLLING_BACK
```

## Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                       User Input                                 │
│  /oki-task tasks.md   OR   /oki-task init (paste content)       │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  1. PARSE                                                        │
│  - Read file or receive pasted content                          │
│  - Extract individual tasks from markdown                        │
│  - Return: Task[]                                                │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  2. ANALYZE (via Subagent)                                       │
│  - Analyzer agent reviews tasks                                  │
│  - Groups related tasks                                          │
│  - Suggests execution order                                      │
│  - Return: TaskGroup[]                                           │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  3. CONFIRM                                                      │
│  - Display grouped tasks to user                                 │
│  - Allow reordering/confirmation                                 │
│  - Return: TaskGroup[] (confirmed)                               │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  4. EXECUTE (Loop)                                               │
│  For each group:                                                 │
│    - Create snapshot (git stash or diff baseline)               │
│    - Spawn subagent with group context                          │
│    For each task in group:                                       │
│      - If ambiguous → PAUSE, ask question, RESUME               │
│      - Execute task                                              │
│      - If failed → retry (max 3)                                 │
│      - If still failed → rollback task changes, mark failed     │
│      - If success → mark complete, continue                     │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  5. SUMMARIZE                                                    │
│  - Generate final report                                         │
│  - List completed/failed/skipped tasks                          │
│  - Show rollback information if needed                          │
│  - Return: ExecutionSummary                                     │
└─────────────────────────────────────────────────────────────────┘
```

## Integration Points

| Service | Integration Pattern | Notes |
|---------|-------------------|-------|
| **OpenCode SDK** | TypeScript SDK client | Use `@opencode-ai/sdk` for session, subagent, and event APIs |
| **Claude Code** | Markdown agent + hooks | Define agents in `.claude/agents/`, use hooks for lifecycle |
| **Git** | CLI commands via Bash | Use git stash/diff for rollback mechanism |
| **File System** | Read/Write tools | Task file parsing, state persistence |
| **User Input** | Platform-specific | Clarifying questions via tool or prompt |

### OpenCode Integration

```typescript
import { createOpencode } from "@opencode-ai/sdk";

// Create client
const { client } = await createOpencode();

// Create session for task group
const session = await client.session.create({
  body: { title: `oki-task: ${groupName}` }
});

// Send task prompt
const result = await client.session.prompt({
  path: { id: session.id },
  body: {
    parts: [{ type: "text", text: taskPrompt }],
  },
});

// Subscribe to events for progress tracking
const events = await client.event.subscribe();
for await (const event of events.stream) {
  if (event.type === "session.idle") {
    // Task complete
  }
}
```

### Claude Code Integration

```yaml
# .claude/agents/oki-task-executor.md
---
name: oki-task-executor
description: Execute development tasks with fresh context
tools: Read, Edit, Write, Bash, Grep, Glob
model: inherit
hooks:
  PostToolUse:
    - matcher: "Edit|Write"
      hooks:
        - type: command
          command: "./scripts/track-changes.sh"
---

You are a task executor. Complete the given task thoroughly.
```

## Suggested Build Order

Based on component dependencies, recommended implementation phases:

### Phase 1: Core Infrastructure (Required First)
1. **Types** - Define Task, TaskGroup, State interfaces
2. **Parser** - Markdown task extraction
3. **State Manager** - Basic state persistence

*Rationale:* Everything else depends on these types and state management.

### Phase 2: Platform Abstraction
1. **Adapter Interface** - Define platform-agnostic interface
2. **OpenCode Adapter** - Implement using SDK (easier to test)
3. **Claude Code Adapter** - Implement using hooks/agents

*Rationale:* Need one working adapter before building orchestrator.

### Phase 3: Task Execution
1. **Orchestrator** - Main execution loop
2. **Rollback Mechanism** - Git-based change tracking
3. **Question Handler** - Blocking for clarification

*Rationale:* Core execution logic depends on working adapters.

### Phase 4: Intelligence Layer
1. **Analyzer Agent** - Task grouping logic
2. **Executor Agent** - Task execution prompts
3. **Summary Generator** - Final report

*Rationale:* Agent prompts can be iterated once core flow works.

### Phase 5: Command Interface
1. **Slash Command** - `/oki-task` entry point
2. **Interactive Mode** - Paste input flow
3. **Status Display** - Progress visualization

*Rationale:* UX polish after core functionality is solid.

## Platform Comparison

| Capability | OpenCode | Claude Code |
|-----------|----------|-------------|
| Custom commands | `.opencode/commands/*.md` | `.claude/commands/*.md` (frontmatter config) |
| Subagents | Task tool, `@mention` | Task tool, foreground/background |
| Lifecycle hooks | Plugin events | Settings.json hooks |
| Session management | SDK client API | Transcript-based |
| Model selection | Per-agent config | Per-agent config |
| Tool permissions | `tools` allowlist | `tools`/`disallowedTools` |
| Plugin system | JS/TS plugins | Markdown plugins + hooks |

### Adapter Interface

```typescript
interface PlatformAdapter {
  // Session management
  createSession(config: SessionConfig): Promise<Session>;
  endSession(session: Session): Promise<void>;
  
  // Execution
  executeTask(session: Session, task: Task): Promise<TaskResult>;
  askQuestion(session: Session, question: string): Promise<string>;
  
  // State
  getChangedFiles(since: string): Promise<string[]>;
  revertChanges(files: string[]): Promise<void>;
  
  // Events
  onTaskComplete(callback: (result: TaskResult) => void): void;
  onError(callback: (error: Error) => void): void;
}
```

## Sources

- OpenCode Agents Documentation: https://opencode.ai/docs/agents (HIGH confidence - official docs)
- OpenCode Plugins Documentation: https://opencode.ai/docs/plugins (HIGH confidence - official docs)
- OpenCode Commands Documentation: https://opencode.ai/docs/commands (HIGH confidence - official docs)
- OpenCode SDK Documentation: https://opencode.ai/docs/sdk (HIGH confidence - official docs)
- Claude Code Overview: https://code.claude.com/docs/en/overview (HIGH confidence - official docs)
- Claude Code Hooks Reference: https://code.claude.com/docs/en/hooks (HIGH confidence - official docs)
- Claude Code Subagents: https://code.claude.com/docs/en/sub-agents (HIGH confidence - official docs)
- BMAD Orchestrator Pattern: .bmad-core/agents/bmad-orchestrator.md (HIGH confidence - local reference)
- BMAD Workflow Management: .bmad-core/utils/workflow-management.md (HIGH confidence - local reference)
