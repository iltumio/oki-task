# Phase 1 Plan: Setup & Installation

**Goal:** Developers can easily install oki-task on their preferred platform
**Requirement:** INSTALL-01

---

## Tasks

### Task 1: Initialize Project Structure

**What:** Create the foundational npm package with TypeScript configuration, CLI entry point, and project structure. This establishes the oki-task package that users will install via npx.

**Files:**
- `package.json` (create)
- `tsconfig.json` (create)
- `src/cli/index.ts` (create - main entry point)
- `src/cli/install.ts` (create - install command)
- `src/cli/types.ts` (create - shared types)

**Action:**
```bash
npm init -y
npm install commander prompts chalk
npm install -D typescript tsx @types/node @types/prompts
```

Configure package.json with:
- `"type": "module"`
- `"bin": { "oki-task": "./dist/cli/index.js" }`
- `"scripts": { "build": "tsc", "dev": "tsx src/cli/index.ts" }`

Create basic CLI with commander:
- `oki-task install` command that invokes `install.ts`
- Placeholder implementation that prints "install command"

**Done when:**
- `npx tsx src/cli/index.ts install` prints something (no errors)
- `npm run build` compiles without errors
- Package structure matches project structure from STACK.md

---

### Task 2: Implement Interactive Installer

**What:** Build the interactive installation flow with prompts for scope (global vs per-project) and platform selection (Claude Code, Crush, or both).

**Files:**
- `src/cli/install.ts` (modify)
- `src/cli/prompts.ts` (create - prompt definitions)
- `src/installer/types.ts` (create)
- `src/installer/config.ts` (create - path constants)

**Action:**
Implement interactive prompts:
1. **Scope selection:** Global (~/.config) vs Per-project (.claude/.crush)
2. **Platform selection:** Multi-select for Claude Code and/or Crush

Support CLI flags for non-interactive use:
- `--global` - Skip scope prompt, use global
- `--local` - Skip scope prompt, use per-project
- `--claude` - Include Claude Code (can combine)
- `--crush` - Include Crush (can combine)

Path constants:
```typescript
// Global paths
CLAUDE_GLOBAL_COMMANDS = "~/.config/claude-code/commands"
CRUSH_GLOBAL_COMMANDS = "~/.config/crush/commands"
CLAUDE_MCP_CONFIG = "~/.config/claude-code/settings.json"
CRUSH_MCP_CONFIG = "~/.config/crush/config.json"

// Per-project paths
CLAUDE_LOCAL_COMMANDS = ".claude/commands"
CRUSH_LOCAL_COMMANDS = ".crush/commands"
```

**Done when:**
- `npx tsx src/cli/index.ts install` shows interactive prompts
- `npx tsx src/cli/index.ts install --global --claude` skips prompts
- Selection returns structured config object (scope + platforms)

---

### Task 3: Write Platform Command Files

**What:** Create and write the `/oki-task` command files to the correct locations for each selected platform. These are Markdown files that define the slash command.

**Files:**
- `src/installer/writer.ts` (create)
- `src/installer/templates/claude-command.ts` (create)
- `src/installer/templates/crush-command.ts` (create)

**Action:**
Create command file templates:

**Claude Code command template** (`.claude/commands/oki-task.md`):
```markdown
---
description: Execute batch of development tasks automatically
---
$ARGUMENTS

Execute the tasks above using the oki-task orchestration system.
[Additional prompt instructions for task execution]
```

**Crush command template** (`.crush/commands/oki-task.md`):
```markdown
---
description: Execute batch of development tasks automatically  
---
$ARGUMENTS

Execute the tasks above using the oki-task orchestration system.
[Additional prompt instructions for task execution]
```

Implement writer that:
1. Expands `~` to home directory
2. Creates parent directories if missing (`mkdir -p`)
3. Writes command file to computed path
4. Handles both global and per-project paths

**Done when:**
- After install, command file exists at correct path
- Command file content is valid Markdown with YAML frontmatter
- `cat ~/.config/claude-code/commands/oki-task.md` shows correct content (for global install)

---

### Task 4: Configure MCP Server

**What:** Add the oki-task MCP server configuration to each platform's config file. This enables the platforms to load oki-task tools.

**Files:**
- `src/installer/mcp-config.ts` (create)
- `src/mcp/server.ts` (create - stub MCP server for now)

**Action:**
For Claude Code (`settings.json` or `claude_desktop_config.json`):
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

For Crush (`config.json`):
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

Implementation:
1. Read existing config file (create if missing)
2. Parse JSON
3. Merge `mcpServers.oki-task` entry (don't overwrite other servers)
4. Write back formatted JSON
5. Create stub MCP server (`src/mcp/server.ts`) that does nothing yet (placeholder for Phase 2)

**Done when:**
- After install, config file contains `oki-task` MCP server entry
- Existing config is preserved (only adds/updates oki-task entry)
- `npx tsx src/mcp/server.ts` runs without crash (even if it does nothing)

---

### Task 5: Handle Updates and Polish

**What:** Detect existing installations and handle updates gracefully. Add success messaging and verify the full install flow works end-to-end.

**Files:**
- `src/installer/detect.ts` (create)
- `src/cli/install.ts` (modify - add detection)
- `src/installer/index.ts` (create - orchestrate full install)

**Action:**
Implement detection:
1. Check if command file already exists at target path
2. Check if MCP config already has oki-task entry
3. If existing found, prompt: "oki-task already installed. Update? (y/n)"
4. If update, overwrite files; if decline, skip

Implement full install orchestration:
```typescript
async function install(config: InstallConfig) {
  const existing = await detectExisting(config);
  if (existing && !await confirmUpdate()) return;
  
  await writeCommandFiles(config);
  await configureMcp(config);
  
  printSuccess(config);
}
```

Success output:
```
Installing...
  ✓ Created command file for Claude Code
  ✓ Created command file for Crush
  ✓ Configured MCP server for Claude Code
  ✓ Configured MCP server for Crush

Done! Run /oki-task in Claude Code or Crush.
```

**Done when:**
- Fresh install works end-to-end
- Re-running install prompts for update
- Success message displays correctly
- `--help` shows usage information

---

## Execution Order

```
Task 1 (Project Setup)
    │
    ▼
Task 2 (Interactive Prompts)
    │
    ▼
Task 3 (Command Files)     Task 4 (MCP Config)
    │                           │
    └───────────┬───────────────┘
                ▼
           Task 5 (Updates & Polish)
```

**Wave 1:** Task 1 (foundation - no dependencies)
**Wave 2:** Task 2 (depends on CLI structure from Task 1)
**Wave 3:** Tasks 3 & 4 (parallel - both depend on installer types from Task 2)
**Wave 4:** Task 5 (depends on Tasks 3 & 4)

---

## Verification

How to verify phase is complete:

1. **Fresh install test:**
   ```bash
   # Build and pack locally
   npm run build && npm pack
   
   # In a temp directory
   cd /tmp && mkdir test-project && cd test-project
   npx oki-task install --global --claude --crush
   
   # Verify files created
   cat ~/.config/claude-code/commands/oki-task.md
   cat ~/.config/crush/commands/oki-task.md
   cat ~/.config/claude-code/settings.json | grep oki-task
   ```

2. **Per-project install test:**
   ```bash
   cd /tmp/test-project
   npx oki-task install --local --claude
   cat .claude/commands/oki-task.md
   ```

3. **Update detection test:**
   ```bash
   npx oki-task install --global --claude
   # Should prompt "already installed, update?"
   ```

4. **Interactive mode test:**
   ```bash
   npx oki-task install
   # Should show interactive prompts for scope and platform
   ```

5. **Command available test:**
   - Open Claude Code in a project
   - Type `/oki-task` 
   - Command should be recognized (even if it doesn't do much yet)

---

## Success Criteria

Phase 1 is complete when:
- [ ] `npx oki-task install` runs without errors
- [ ] Interactive prompts work for scope and platform selection
- [ ] CLI flags (`--global`, `--local`, `--claude`, `--crush`) work
- [ ] Command files are created in correct locations
- [ ] MCP server config is added without breaking existing config
- [ ] Update detection prompts before overwriting
- [ ] `/oki-task` command is available in Claude Code after install
- [ ] `/oki-task` command is available in Crush after install
