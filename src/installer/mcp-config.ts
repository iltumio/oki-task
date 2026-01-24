import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname } from "path";
import { getMcpConfigPath } from "./config.js";
import type { Platform, InstallConfig } from "../cli/types.js";

/**
 * MCP server configuration for Claude Code
 * Claude uses mcpServers at root level with type: "stdio"
 */
interface ClaudeMcpServerConfig {
  type: "stdio";
  command: string;
  args: string[];
}

/**
 * MCP server configuration for opencode
 * opencode uses type: "local" with command as array
 */
interface OpencodeMcpServerConfig {
  type: "local";
  command: string[];
  enabled?: boolean;
}

/**
 * Claude Code config structure: { mcpServers: { ... } }
 */
interface ClaudeConfig {
  mcpServers?: Record<string, ClaudeMcpServerConfig>;
  [key: string]: unknown;
}

/**
 * opencode config structure: { mcp: { "server-name": { type, command, enabled } } }
 */
interface OpencodeConfig {
  mcp?: Record<string, OpencodeMcpServerConfig>;
  [key: string]: unknown;
}

type McpConfig = ClaudeConfig | OpencodeConfig;

const OKI_TASK_CLAUDE_CONFIG: ClaudeMcpServerConfig = {
  type: "stdio",
  command: "npx",
  args: ["-y", "oki-task-mcp"],
};

const OKI_TASK_OPENCODE_CONFIG: OpencodeMcpServerConfig = {
  type: "local",
  command: ["npx", "-y", "oki-task-mcp"],
  enabled: true,
};

async function readConfigFile(path: string): Promise<McpConfig> {
  try {
    const content = await readFile(path, "utf-8");
    return JSON.parse(content) as McpConfig;
  } catch {
    // File doesn't exist or isn't valid JSON - return empty config
    return {};
  }
}

/**
 * Configure MCP for Claude Code
 * Config structure: { mcpServers: { "oki-task": { command, args } } }
 */
function configureClaudeMcp(config: ClaudeConfig): ClaudeConfig {
  config.mcpServers = config.mcpServers || {};
  config.mcpServers["oki-task"] = OKI_TASK_CLAUDE_CONFIG;
  return config;
}

/**
 * Configure MCP for opencode
 * Config structure: { mcp: { "oki-task": { type: "local", command: [...], enabled: true } } }
 */
function configureOpencodeMcp(config: OpencodeConfig): OpencodeConfig {
  config.mcp = config.mcp || {};
  config.mcp["oki-task"] = OKI_TASK_OPENCODE_CONFIG;
  return config;
}

export async function configureMcp(
  platform: Platform
): Promise<{ path: string; updated: boolean }> {
  const path = getMcpConfigPath(platform);

  // Ensure directory exists
  await mkdir(dirname(path), { recursive: true });

  // Read existing config
  const config = await readConfigFile(path);

  // Apply platform-specific configuration
  let updatedConfig: McpConfig;
  if (platform === "claude") {
    updatedConfig = configureClaudeMcp(config as ClaudeConfig);
  } else {
    updatedConfig = configureOpencodeMcp(config as OpencodeConfig);
  }

  // Write back
  await writeFile(path, JSON.stringify(updatedConfig, null, 2) + "\n", "utf-8");

  return { path, updated: true };
}

export async function configureMcpForPlatforms(
  config: InstallConfig
): Promise<void> {
  for (const platform of config.platforms) {
    await configureMcp(platform);
  }
}
