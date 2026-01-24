# Stack Research

**Domain:** AI coding assistant plugins (opencode/Crush and Claude Code)
**Researched:** 2025-01-24
**Confidence:** HIGH

## Executive Summary

Building plugins for AI coding assistants in 2025 requires understanding two distinct but converging architectures:

1. **Claude Code** (Anthropic): Uses CLAUDE.md files, subagents, custom commands, and MCP servers
2. **Crush** (formerly opencode): Uses AGENTS.md files, custom commands, and MCP servers

Both platforms converge on **Model Context Protocol (MCP)** as the standard extension mechanism for tools. Both support **custom slash commands** via Markdown files with YAML frontmatter. The key difference is Claude Code's richer subagent system and Anthropic's new **Claude Agent SDK** for programmatic control.

**Critical insight**: The PROJECT.md states "opencode and Claude Code share similar architecture" - this is accurate. However, opencode has been **archived** (Sep 2025) and succeeded by **Crush** from Charmbracelet. The codebase remains nearly identical but is now maintained under the Crush name.

## Recommended Stack

### Core Technologies
| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| TypeScript | 5.6+ | Core plugin logic | Both platforms support TS/Node.js for MCP servers, commands, and the Agent SDK. Type safety essential for complex task orchestration. | HIGH |
| Node.js | 22 LTS | Runtime | Long-term support, native ES modules, fastest startup for CLI tools | HIGH |
| @modelcontextprotocol/sdk | latest | MCP server development | Official SDK for creating tools that both Claude Code and Crush can consume | HIGH |
| @anthropic-ai/claude-agent-sdk | latest | Claude Code programmatic control | New SDK (Jan 2025) enables spawning agents, session management, hooks - exactly what oki-task needs | HIGH |
| zod | 3.x | Schema validation | Official recommendation for MCP tool input schemas, TypeScript-first | HIGH |

### Platform-Specific Extensions
| Platform | Extension Type | File Location | Purpose |
|----------|---------------|---------------|---------|
| Claude Code | Subagents | `.claude/agents/*.md` | Analyzer agent, executor agents |
| Claude Code | Custom Commands | `.claude/commands/*.md` | `/oki-task` entry point |
| Claude Code | Memory/Context | `CLAUDE.md` | Project context and instructions |
| Crush | Custom Commands | `.crush/commands/*.md` or `~/.config/crush/commands/` | `/oki-task` entry point |
| Crush | Context | `AGENTS.md` or `CRUSH.md` | Project context (configurable via `initialize_as`) |

### Supporting Libraries
| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| tsx | 4.x | TypeScript execution | Development and running TS without build step | HIGH |
| commander | 12.x | CLI argument parsing | If building standalone CLI wrapper | MEDIUM |
| yaml | 2.x | YAML parsing | Parsing frontmatter from command files | HIGH |
| gray-matter | 4.x | Frontmatter extraction | Parsing YAML frontmatter from Markdown files | HIGH |
| simple-git | 3.x | Git operations | Rollback functionality, change tracking | HIGH |
| p-queue | 8.x | Concurrency control | Task execution queue management | HIGH |
| prompts | 2.x | Interactive CLI | User confirmation, task clarification | MEDIUM |

### Development Tools
| Tool | Purpose | Notes |
|------|---------|-------|
| Vitest | Testing | Fast, TypeScript-native, ESM-first |
| ESLint + typescript-eslint | Linting | Catch errors before runtime |
| Prettier | Formatting | Consistent code style |
| tsup | Bundling | Fast, zero-config TypeScript bundler |
| changesets | Versioning | Monorepo-friendly if supporting multiple platforms |

## Architecture Decision: MCP vs Custom Commands vs Agent SDK

### Option 1: MCP Server (Recommended for Tools)
**When**: You need to expose tools that the AI can call during task execution.

```typescript
// MCP tool example - task status tracking
server.registerTool("get_task_status", {
  description: "Get status of current task batch",
  inputSchema: { taskId: z.string().optional() }
}, async ({ taskId }) => {
  return { content: [{ type: "text", text: JSON.stringify(taskState) }] };
});
```

**Pros**: Works on both platforms, official protocol, well-documented
**Cons**: MCP servers are "dumb" - they provide tools, not orchestration

### Option 2: Custom Slash Commands (Recommended for Entry Points)
**When**: You need user-invokable entry points like `/oki-task`.

Claude Code (`.claude/commands/oki-task.md`):
```markdown
---
description: Execute batch of development tasks
---
$ARGUMENTS

Parse the tasks above and execute them using the task orchestration system.
For each task, spawn a fresh subagent context...
```

Crush (`.crush/commands/oki-task.md`):
```markdown
RUN cat tasks.md
Execute each task in sequence...
```

**Pros**: Native to both platforms, no external dependencies
**Cons**: Limited programmatic control, relies on prompt engineering

### Option 3: Claude Agent SDK (Recommended for Orchestration)
**When**: You need programmatic control over agent spawning, sessions, and execution.

```typescript
import { query, ClaudeAgentOptions } from "@anthropic-ai/claude-agent-sdk";

for await (const message of query({
  prompt: taskDescription,
  options: {
    allowedTools: ["Read", "Edit", "Bash"],
    permissionMode: "acceptEdits"
  }
})) {
  // Handle task execution, track status, implement retry logic
}
```

**Pros**: Full programmatic control, session management, hooks for validation
**Cons**: Claude Code only (no Crush equivalent), requires ANTHROPIC_API_KEY

### Recommended Hybrid Approach

```
User invokes:    /oki-task tasks.md
                      |
                      v
Custom Command:  oki-task.md (Markdown entry point)
                      |
                      v
MCP Server:      Exposes task tracking tools
                      |
                      v
Agent SDK:       Orchestrates task execution (Claude Code)
       or
Subagents:       Alternative for Crush (uses built-in agent tool)
```

## Installation

```bash
# Initialize project
npm init -y

# Core dependencies
npm install @modelcontextprotocol/sdk zod

# For Claude Code programmatic control
npm install @anthropic-ai/claude-agent-sdk

# Supporting libraries
npm install yaml gray-matter simple-git p-queue

# Development dependencies
npm install -D typescript tsx vitest @types/node
npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin
npm install -D prettier tsup
```

## Project Structure

```
oki-task/
├── src/
│   ├── core/                    # Shared core logic
│   │   ├── task-parser.ts       # Parse task lists
│   │   ├── task-analyzer.ts     # Group related tasks
│   │   ├── task-executor.ts     # Execute tasks
│   │   ├── rollback.ts          # Git-based rollback
│   │   └── types.ts             # Shared types
│   ├── mcp/                     # MCP server
│   │   └── server.ts            # Tool definitions
│   ├── claude-code/             # Claude Code specific
│   │   ├── agent-sdk.ts         # Agent SDK orchestration
│   │   └── commands/            # Custom commands
│   └── crush/                   # Crush specific
│       └── commands/            # Custom commands
├── .claude/                     # Claude Code config
│   ├── commands/
│   │   └── oki-task.md
│   └── agents/
│       └── task-analyzer.md
├── .crush/                      # Crush config (or crush.json)
│   └── commands/
│       └── oki-task.md
├── package.json
└── tsconfig.json
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|------------------------|
| TypeScript | Python | If team prefers Python; MCP SDK available in both |
| @modelcontextprotocol/sdk | Raw JSON-RPC | Never - SDK handles protocol complexity |
| claude-agent-sdk | Direct API calls | If need lower-level control or non-Claude models |
| simple-git | isomorphic-git | If need browser compatibility (unlikely for CLI) |
| Vitest | Jest | If already using Jest ecosystem |
| tsup | esbuild/rollup | If need more bundling customization |
| zod | TypeBox/Yup | If prefer different validation style (zod is standard for MCP) |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| opencode | Archived Sept 2025, succeeded by Crush | Crush (charmbracelet/crush) |
| console.log in MCP servers | Corrupts JSON-RPC on stdio transport | console.error or logging library |
| Global npm installs for MCP | Unreliable paths, version conflicts | npx -y @package or local install |
| Synchronous file operations | Blocks event loop, poor performance | async/await with fs/promises |
| Hard-coded model names | Models change frequently | Use platform defaults or config |
| DIY agent loop | Reinventing complex logic | Agent SDK or platform subagents |
| Storing secrets in config | Security risk | Environment variables |
| Single monolithic command | Hard to test, maintain | Separate core logic from entry points |

## Platform Compatibility Notes

### Claude Code Specifics
- **Subagents**: Rich system with `tools`, `model`, `permissionMode`, `hooks`, `skills`
- **Hooks**: PreToolUse, PostToolUse, Stop, SubagentStart, SubagentStop
- **Sessions**: Resume, fork, auto-compact at ~95% context
- **Agent SDK**: Programmatic access to all Claude Code capabilities
- **Managed settings**: Enterprise deployment via system paths

### Crush Specifics
- **Config schema**: `crush.json` or `.crush.json`
- **Commands**: Similar to Claude Code but with `RUN` and `READ` directives
- **Skills**: Supports Agent Skills standard (folders with SKILL.md)
- **No Agent SDK equivalent**: Must use subagents via built-in `agent` tool
- **Attribution**: Configurable commit trailers and PR descriptions

### Cross-Platform Strategy
1. **Core logic**: Pure TypeScript, no platform dependencies
2. **MCP server**: Single implementation, works everywhere
3. **Entry points**: Platform-specific command files
4. **Orchestration**: Agent SDK for Claude Code, subagent tool for Crush

## Configuration Files

### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "declaration": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### package.json (key fields)
```json
{
  "type": "module",
  "exports": {
    ".": "./dist/index.js",
    "./mcp": "./dist/mcp/server.js"
  },
  "bin": {
    "oki-task-mcp": "./dist/mcp/server.js"
  },
  "scripts": {
    "build": "tsup src/index.ts src/mcp/server.ts --format esm --dts",
    "dev": "tsx watch src/index.ts",
    "test": "vitest",
    "mcp:dev": "tsx src/mcp/server.ts"
  }
}
```

## Sources

**HIGH Confidence (Official Documentation):**
- Claude Code Settings: https://docs.anthropic.com/en/docs/claude-code/settings
- Claude Code MCP: https://docs.anthropic.com/en/docs/claude-code/mcp
- Claude Code Subagents: https://docs.anthropic.com/en/docs/claude-code/sub-agents
- Claude Agent SDK: https://docs.anthropic.com/en/docs/agent-sdk/overview
- MCP Server Quickstart: https://modelcontextprotocol.io/quickstart/server
- Crush GitHub: https://github.com/charmbracelet/crush
- Crush Config Schema: https://github.com/charmbracelet/crush/blob/main/schema.json

**MEDIUM Confidence (Verified with Official):**
- opencode archived: https://github.com/opencode-ai/opencode (archived Sept 2025)
- MCP SDK npm: @modelcontextprotocol/sdk

**Notes:**
- OpenCode was archived September 18, 2025 and development continues under Crush
- Claude Agent SDK was recently renamed from "Claude Code SDK"
- Both platforms are actively developed with frequent updates
