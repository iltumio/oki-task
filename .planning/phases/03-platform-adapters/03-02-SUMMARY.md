---
phase: "03-platform-adapters"
plan: "02"
subsystem: "platform-adapters"
tags: ["slash-commands", "mcp-config", "claude", "crush", "templates"]
dependency-graph:
  requires:
    - "03-01 (MCP server)"
  provides:
    - "Slash command templates using MCP tools"
    - "Platform-specific MCP configuration"
  affects:
    - "03-03 (installer integration)"
tech-stack:
  added: []
  patterns:
    - "Prompt templates instructing AI to use MCP tools"
    - "Platform-specific config structures (Claude vs Crush)"
key-files:
  created: []
  modified:
    - "src/installer/templates/claude-command.ts"
    - "src/installer/templates/crush-command.ts"
    - "src/installer/mcp-config.ts"
decisions:
  - id: "identical-templates"
    summary: "Both platform templates are identical for parity"
    rationale: "PLAT-04 requires functionally identical behavior"
  - id: "mcp-config-structure"
    summary: "Platform-specific MCP config structures"
    rationale: "Claude uses mcpServers at root; Crush uses mcp.mcpServers with type:stdio"
metrics:
  duration: "~3 minutes"
  completed: "2026-01-24"
---

# Phase 03 Plan 02: Slash Commands & MCP Config Summary

**One-liner:** Updated slash command templates to use MCP tools and fixed platform-specific MCP configuration structures

## What Was Built

### Slash Command Templates

Both `claude-command.ts` and `crush-command.ts` now contain identical prompt templates that instruct the AI to:

1. **Use MCP tools** (not execute code directly):
   - `list_tasks` - Parse task files
   - `get_status` - Check execution state
   - `test` - Verify oki-task is working

2. **Handle different input types**:
   - File paths (.md, .yaml, .json, .yml) -> use list_tasks
   - "init" -> interactive task entry
   - "test" -> verify MCP server
   - "status" -> check current state

### Platform-Specific MCP Configuration

Updated `mcp-config.ts` to handle platform differences:

| Aspect | Claude Code | Crush |
|--------|-------------|-------|
| Config key | `mcpServers` at root | `mcp.mcpServers` nested |
| Type field | Not needed | Required: `"type": "stdio"` |
| Config file | `settings.json` | `config.json` |

**Claude config structure:**
```json
{
  "mcpServers": {
    "oki-task": {
      "command": "npx",
      "args": ["-y", "oki-task-mcp"]
    }
  }
}
```

**Crush config structure:**
```json
{
  "mcp": {
    "mcpServers": {
      "oki-task": {
        "type": "stdio",
        "command": "npx",
        "args": ["-y", "oki-task-mcp"]
      }
    }
  }
}
```

## Commits

| Commit | Description |
|--------|-------------|
| `937612c` | Update slash command templates to use MCP tools |
| `5df6493` | Fix MCP config for platform differences |

## Decisions Made

1. **Identical templates for platform parity (PLAT-04)** - Both Claude and Crush templates contain exactly the same prompt content, differing only in export variable names

2. **Platform-specific MCP config structures** - Following research findings that Claude uses `mcpServers` at root while Crush uses nested `mcp.mcpServers` with type field

## Key Integration Points

- Templates reference MCP tools: `list_tasks`, `get_status`, `test`
- MCP config paths defined in `config.ts` unchanged
- `configureMcp()` function now applies platform-specific transformations
- Type safety with `ClaudeMcpServerConfig` and `CrushMcpServerConfig` interfaces

## Verification Results

- TypeScript builds without errors
- Templates contain all required MCP tool references (8 occurrences)
- Templates are identical except for export variable name
- Platform-specific config structures verified

## Deviations from Plan

None - plan executed exactly as written.

## Next Phase Readiness

Ready for 03-03 (installer integration):
- Slash commands instruct AI to use MCP tools
- MCP config handles platform differences
- Both platforms will work identically (parity requirement met)
