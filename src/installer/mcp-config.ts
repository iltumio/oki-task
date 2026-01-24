import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname } from "path";
import { getMcpConfigPath } from "./config.js";
import type { Platform, InstallConfig } from "../cli/types.js";

/**
 * MCP server configuration for Claude Code
 * Claude uses mcpServers at root level, no type field needed
 */
interface ClaudeMcpServerConfig {
  command: string;
  args: string[];
}

/**
 * MCP server configuration for Crush
 * Crush requires type: "stdio" field
 */
interface CrushMcpServerConfig {
  type: "stdio";
  command: string;
  args: string[];
}

/**
 * Claude Code config structure: { mcpServers: { ... } }
 */
interface ClaudeConfig {
  mcpServers?: Record<string, ClaudeMcpServerConfig>;
  [key: string]: unknown;
}

/**
 * Crush config structure: { mcp: { mcpServers: { ... } } }
 */
interface CrushConfig {
  mcp?: {
    mcpServers?: Record<string, CrushMcpServerConfig>;
  };
  [key: string]: unknown;
}

type McpConfig = ClaudeConfig | CrushConfig;

const OKI_TASK_CLAUDE_CONFIG: ClaudeMcpServerConfig = {
  command: "npx",
  args: ["-y", "oki-task-mcp"],
};

const OKI_TASK_CRUSH_CONFIG: CrushMcpServerConfig = {
  type: "stdio",
  command: "npx",
  args: ["-y", "oki-task-mcp"],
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
 * Configure MCP for Crush
 * Config structure: { mcp: { mcpServers: { "oki-task": { type, command, args } } } }
 */
function configureCrushMcp(config: CrushConfig): CrushConfig {
  config.mcp = config.mcp || {};
  config.mcp.mcpServers = config.mcp.mcpServers || {};
  config.mcp.mcpServers["oki-task"] = OKI_TASK_CRUSH_CONFIG;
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
    updatedConfig = configureCrushMcp(config as CrushConfig);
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
