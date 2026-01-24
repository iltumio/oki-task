import { homedir } from "os";
import { join } from "path";
import type { InstallScope, Platform } from "../cli/types.js";

// Global paths (in ~/.config)
const CONFIG_DIR = join(homedir(), ".config");

export const PATHS = {
  claude: {
    global: {
      commands: join(CONFIG_DIR, "claude-code", "commands"),
      mcpConfig: join(CONFIG_DIR, "claude-code", "settings.json"),
    },
    local: {
      commands: ".claude/commands",
      // MCP config is always global for Claude Code
      mcpConfig: join(CONFIG_DIR, "claude-code", "settings.json"),
    },
  },
  crush: {
    global: {
      commands: join(CONFIG_DIR, "crush", "commands"),
      mcpConfig: join(CONFIG_DIR, "crush", "config.json"),
    },
    local: {
      commands: ".crush/commands",
      // MCP config is always global for Crush
      mcpConfig: join(CONFIG_DIR, "crush", "config.json"),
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
