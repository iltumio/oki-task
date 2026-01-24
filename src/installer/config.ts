import { homedir } from "os";
import { join } from "path";
import type { InstallScope, Platform } from "../cli/types.js";

// Global paths
const HOME_DIR = homedir();
const CONFIG_DIR = join(HOME_DIR, ".config");

export const PATHS = {
  claude: {
    global: {
      commands: join(HOME_DIR, ".claude", "commands"),
      mcpConfig: join(HOME_DIR, ".claude.json"),
    },
    local: {
      commands: ".claude/commands",
      // MCP config is always global for Claude Code
      mcpConfig: join(HOME_DIR, ".claude.json"),
    },
  },
  opencode: {
    global: {
      commands: join(CONFIG_DIR, "opencode", "commands"),
      mcpConfig: join(CONFIG_DIR, "opencode", "opencode.json"),
    },
    local: {
      commands: ".opencode/commands",
      // MCP config is always global for opencode
      mcpConfig: join(CONFIG_DIR, "opencode", "opencode.json"),
    },
  },
} as const;

export function getCommandPath(platform: Platform, scope: InstallScope): string {
  return join(PATHS[platform][scope].commands, "oki-task.md");
}

export function getMcpConfigPath(platform: Platform): string {
  // MCP config is always in global location
  return PATHS[platform].global.mcpConfig;
}
