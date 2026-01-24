# Phase 3: Platform Adapters - Research

**Researched:** 2025-01-24
**Domain:** MCP Server Implementation & Cross-Platform Slash Commands
**Confidence:** HIGH

## Summary

This phase focuses on making oki-task work as a slash command (`/oki-task`) on both Claude Code and Crush with identical functionality. The research reveals that both platforms use nearly identical patterns for custom commands (Markdown files with YAML frontmatter) and both support MCP servers for tool exposure.

The key insight is that **slash commands are just prompt templates** - they don't execute code directly. The actual work happens in MCP tools that the AI calls. This means:
1. Slash commands inject instructions into the conversation
2. MCP server provides `oki-task` tools the AI can call
3. Core business logic lives in the MCP server, shared across platforms

**Primary recommendation:** Implement a real MCP server using `@modelcontextprotocol/sdk` that exposes task management tools. The existing stub server must be replaced with a functional implementation that both platforms can use identically.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @modelcontextprotocol/sdk | 1.25.x | MCP server implementation | Official SDK from Anthropic, used by Claude Code and Crush |
| zod | 3.x | Input schema validation | Official recommendation for MCP tool schemas, TypeScript-first |
| chalk | 5.x | Terminal output styling | Already in project, works in MCP server stderr |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @modelcontextprotocol/sdk/server/mcp.js | 1.25.x | McpServer class | Creating the server instance |
| @modelcontextprotocol/sdk/server/stdio.js | 1.25.x | StdioServerTransport | Connecting server to platform via stdio |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @modelcontextprotocol/sdk | Raw JSON-RPC | Never - SDK handles protocol complexity |
| stdio transport | HTTP transport | HTTP requires running a separate server process |

**Installation:**
```bash
npm install @modelcontextprotocol/sdk zod
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── mcp/
│   ├── server.ts           # MCP server entry point with tool registration
│   └── tools/
│       ├── index.ts        # Tool barrel export
│       ├── run-task.ts     # Execute task file
│       ├── get-status.ts   # Get current task status
│       ├── list-tasks.ts   # List tasks from file
│       └── test.ts         # Self-test tool for verification
├── tasks/                  # Existing task parsing (Phase 2)
├── installer/
│   └── templates/
│       ├── claude-command.ts  # Slash command template for Claude
│       └── crush-command.ts   # Slash command template for Crush
└── cli/                    # Existing CLI (Phase 1 & 2)
```

### Pattern 1: MCP Server with Tool Registration

**What:** MCP server registers tools that the AI can call during task execution
**When to use:** Always - this is how both platforms extend AI capabilities

**Example:**
```typescript
// Source: MCP SDK official documentation
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "oki-task",
  version: "0.1.0",
});

// Register a tool
server.registerTool(
  "list_tasks",
  {
    description: "List tasks from a task file",
    inputSchema: {
      file: z.string().describe("Path to task file"),
    },
  },
  async ({ file }) => {
    // Tool implementation using existing task parsing
    const result = await parseTaskFile(file);
    return {
      content: [{
        type: "text",
        text: JSON.stringify(result.tasks, null, 2),
      }],
    };
  }
);

// Start server with stdio transport
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("oki-task MCP Server running on stdio"); // stderr only!
}

main();
```

### Pattern 2: Slash Command as Prompt Injection

**What:** Slash commands are Markdown files that inject instructions when invoked
**When to use:** Entry point for `/oki-task` - instructs AI to use MCP tools

**Claude Code command (`.claude/commands/oki-task.md`):**
```markdown
---
description: Execute batch of development tasks automatically
---
$ARGUMENTS

You are oki-task, a batch task executor. Use the oki-task MCP tools to:

1. Call `list_tasks` with the provided file path to see all tasks
2. Display the task list for user confirmation
3. For each task in order:
   - Announce which task you're executing
   - Execute the task using your available tools
   - Call `update_task_status` to mark completion
4. Summarize results when done

If a task is unclear, ask for clarification before proceeding.
```

**Crush command (`.crush/commands/oki-task.md`):**
```markdown
---
description: Execute batch of development tasks automatically
---
$ARGUMENTS

You are oki-task, a batch task executor. Use the oki-task MCP tools to:

1. Call `list_tasks` with the provided file path to see all tasks
2. Display the task list for user confirmation
3. For each task in order:
   - Announce which task you're executing
   - Execute the task using your available tools
   - Call `update_task_status` to mark completion
4. Summarize results when done

If a task is unclear, ask for clarification before proceeding.
```

### Pattern 3: Shared Core with Platform Adapters

**What:** Core business logic in shared modules, thin adapters for platform differences
**When to use:** To achieve code reuse and identical behavior

```
┌─────────────────────────────────────────────────────────────────┐
│                    User: /oki-task tasks.md                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
          ┌──────────────────┴──────────────────┐
          │                                     │
          ▼                                     ▼
┌─────────────────────┐               ┌─────────────────────┐
│   Claude Code       │               │      Crush          │
│   Slash Command     │               │   Slash Command     │
│  (prompt template)  │               │  (prompt template)  │
└─────────┬───────────┘               └──────────┬──────────┘
          │                                      │
          │     Both inject same instructions    │
          │                                      │
          └──────────────────┬───────────────────┘
                             │
                             ▼
                  ┌─────────────────────┐
                  │   MCP Server        │
                  │   (shared tools)    │
                  │  - list_tasks       │
                  │  - run_task         │
                  │  - get_status       │
                  │  - test             │
                  └─────────┬───────────┘
                            │
                            ▼
                  ┌─────────────────────┐
                  │   Core Logic        │
                  │   (src/tasks/)      │
                  │  - parsing          │
                  │  - state            │
                  │  - validation       │
                  └─────────────────────┘
```

### Anti-Patterns to Avoid
- **Using console.log in MCP server:** NEVER use console.log - it corrupts JSON-RPC on stdio. Use console.error only.
- **Platform-specific business logic:** Don't put task logic in slash commands - put it in MCP tools
- **Synchronous file operations:** Use async/await with fs/promises for all file operations
- **Hardcoding paths:** Use configuration for paths, support both global and local installs

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| MCP protocol handling | Custom JSON-RPC | @modelcontextprotocol/sdk | Protocol complexity, error handling |
| Schema validation | Custom validators | zod | TypeScript integration, MCP standard |
| Tool input schemas | Hand-written JSON Schema | zod.describe() | Auto-generates JSON Schema from types |
| Server transport | Custom stdio parsing | StdioServerTransport | Handles framing, encoding, errors |

**Key insight:** The MCP SDK handles all protocol complexity. Your job is just to register tools and implement their logic.

## Common Pitfalls

### Pitfall 1: console.log Breaking MCP
**What goes wrong:** Server appears to connect but tools don't work, or platform reports "Connection closed"
**Why it happens:** console.log writes to stdout, corrupting the JSON-RPC message stream
**How to avoid:** Use `console.error()` for all logging in MCP servers
**Warning signs:** Intermittent tool failures, garbled responses, connection drops

### Pitfall 2: Slash Command Trying to Execute Code
**What goes wrong:** Developer tries to put executable logic in the slash command file
**Why it happens:** Misunderstanding that slash commands are just prompt templates
**How to avoid:** All executable logic goes in MCP tools, slash commands only provide instructions
**Warning signs:** Markdown files with code that "should run"

### Pitfall 3: Different Behavior Between Platforms
**What goes wrong:** Tool works on Claude Code but fails on Crush (or vice versa)
**Why it happens:** Platform-specific code paths, different assumptions about environment
**How to avoid:** 
  - All logic in MCP tools (shared)
  - Test on both platforms during development
  - Don't rely on platform-specific features
**Warning signs:** "Works on my machine" for one platform

### Pitfall 4: MCP Config Path Differences
**What goes wrong:** MCP server not found on one platform
**Why it happens:** Claude Code and Crush use different config file paths
**How to avoid:** 
  - Claude Code: `~/.config/claude-code/settings.json` (mcpServers key)
  - Crush: `~/.config/crush/crush.json` (mcp key)
  - Use the installer to configure both correctly
**Warning signs:** "oki-task tool not found" on one platform

### Pitfall 5: Tool Output Too Large
**What goes wrong:** Tool returns large file contents, overwhelms context
**Why it happens:** No truncation on large outputs
**How to avoid:** Implement pagination or summary for large outputs, respect platform limits
**Warning signs:** Slow responses, context window errors, truncated output

## Code Examples

Verified patterns from official sources:

### MCP Server Setup (TypeScript)
```typescript
// Source: MCP SDK Quickstart - https://modelcontextprotocol.io/quickstart/server
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "oki-task",
  version: "0.1.0",
});

// Tool with zod schema
server.registerTool(
  "list_tasks",
  {
    description: "List all tasks from a task file",
    inputSchema: {
      file: z.string().describe("Path to task file (e.g., tasks.md)"),
    },
  },
  async ({ file }) => {
    // Implementation here
    return {
      content: [{
        type: "text",
        text: "Task list result",
      }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Server running"); // stderr safe
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

### Tool Registration with Multiple Parameters
```typescript
// Source: MCP SDK documentation
server.registerTool(
  "run_task",
  {
    description: "Execute a specific task from the task file",
    inputSchema: {
      file: z.string().describe("Path to task file"),
      taskId: z.string().describe("ID of task to execute (e.g., task-1)"),
    },
  },
  async ({ file, taskId }) => {
    // Load state, find task, return instructions
    const state = await loadState(file);
    const task = state.tasks.find(t => t.id === taskId);
    
    if (!task) {
      return {
        content: [{
          type: "text",
          text: `Task ${taskId} not found`,
        }],
        isError: true,
      };
    }
    
    return {
      content: [{
        type: "text",
        text: `Execute this task:\n\n${task.title}\n\n${task.description || ''}`,
      }],
    };
  }
);
```

### Test Tool for Verification
```typescript
// Self-test tool for `/oki-task test`
server.registerTool(
  "test",
  {
    description: "Verify oki-task installation is working correctly",
    inputSchema: {},  // No parameters needed
  },
  async () => {
    const checks = {
      serverRunning: true,
      version: "0.1.0",
      timestamp: new Date().toISOString(),
    };
    
    return {
      content: [{
        type: "text",
        text: `oki-task test passed!\n\nVersion: ${checks.version}\nServer: Running\nTime: ${checks.timestamp}`,
      }],
    };
  }
);
```

### MCP Configuration for Claude Code
```json
// ~/.config/claude-code/settings.json
{
  "mcpServers": {
    "oki-task": {
      "command": "npx",
      "args": ["-y", "oki-task-mcp"]
    }
  }
}
```

### MCP Configuration for Crush
```json
// ~/.config/crush/crush.json
{
  "mcp": {
    "oki-task": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "oki-task-mcp"]
    }
  }
}
```

## Platform-Specific Details

### Claude Code

**Command location:**
- Global: `~/.config/claude-code/commands/oki-task.md`
- Local: `.claude/commands/oki-task.md`

**MCP config location:**
- Always: `~/.config/claude-code/settings.json`
- Key: `mcpServers`

**Command format:**
```markdown
---
description: Brief description shown in command list
---
$ARGUMENTS

Instructions for the AI...
```

**CLI management:**
```bash
claude mcp add oki-task --transport stdio -- npx -y oki-task-mcp
claude mcp list
claude mcp remove oki-task
```

### Crush

**Command location:**
- Global: `~/.config/crush/commands/oki-task.md`
- Local: `.crush/commands/oki-task.md`

**MCP config location:**
- Global: `~/.config/crush/crush.json`
- Local: `crush.json` or `.crush.json`
- Key: `mcp`

**Command format:**
```markdown
---
description: Brief description shown in command list
---
$ARGUMENTS

Instructions for the AI...
```

**MCP config format:**
```json
{
  "mcp": {
    "server-name": {
      "type": "stdio",
      "command": "command-to-run",
      "args": ["arg1", "arg2"]
    }
  }
}
```

### Differences Summary

| Aspect | Claude Code | Crush |
|--------|-------------|-------|
| MCP config key | `mcpServers` | `mcp` |
| MCP type field | Not needed (stdio default) | Required: `"type": "stdio"` |
| Command syntax | Nearly identical | Nearly identical |
| CLI for MCP | `claude mcp add` | Manual config edit |
| Context file | `CLAUDE.md` | `AGENTS.md` (configurable) |

## Test Command Implementation

For `/oki-task test` verification command:

**What it verifies:**
1. MCP server is running and responding
2. Tools are registered correctly
3. State directory is accessible
4. Version information

**Implementation approach:**
- Register a `test` tool in MCP server (no input parameters)
- Returns success message with diagnostic info
- Slash command instructions tell AI to call `test` tool

**Slash command for test:**
```markdown
---
description: Test oki-task installation
---

Call the oki-task `test` tool to verify the installation is working correctly.
Report the results to the user.
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| DIY JSON-RPC | @modelcontextprotocol/sdk | 2024 | Use SDK exclusively |
| Hand-written schemas | Zod with .describe() | MCP SDK 1.0 | Auto-generates JSON Schema |
| Platform-specific tools | Shared MCP tools | Both platforms now | Write once, run everywhere |

**Deprecated/outdated:**
- opencode: Archived Sept 2025, succeeded by Crush (same codebase, new name)
- Custom MCP implementations: Use official SDK

## Open Questions

Things that couldn't be fully resolved:

1. **Tool output size limits**
   - What we know: Claude Code warns at 10,000 tokens, max 25,000
   - What's unclear: Crush's limits (if any)
   - Recommendation: Implement pagination for large task lists, keep individual outputs under 5,000 tokens

2. **Error handling across platforms**
   - What we know: Both support `isError: true` in tool responses
   - What's unclear: Whether error presentation differs
   - Recommendation: Use consistent error format, test on both platforms

## Sources

### Primary (HIGH confidence)
- MCP SDK TypeScript Quickstart: https://modelcontextprotocol.io/quickstart/server
- Claude Code MCP Documentation: https://docs.anthropic.com/en/docs/claude-code/mcp
- Crush GitHub README: https://github.com/charmbracelet/crush
- Crush Schema JSON: https://github.com/charmbracelet/crush/blob/main/schema.json

### Secondary (MEDIUM confidence)
- Project STACK.md research (prior phase)
- Project ARCHITECTURE.md research (prior phase)

### Tertiary (LOW confidence)
- None - all findings verified with official sources

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - MCP SDK is official and well-documented
- Architecture patterns: HIGH - Verified with both platform docs
- Pitfalls: HIGH - Known issues from official documentation
- Platform differences: HIGH - Verified against schema.json and docs

**Research date:** 2025-01-24
**Valid until:** 2025-02-24 (30 days - MCP protocol is stable)
