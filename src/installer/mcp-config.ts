import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname, join } from "path";
import { execSync } from "child_process";
import { getMcpConfigPath } from "./config.js";
import type { Platform, InstallConfig, InstallScope } from "../cli/types.js";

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

/**
 * Get the full path to the oki-task-mcp binary.
 * For global installs, uses npm prefix to find the global bin directory.
 * For local installs, uses npx which will find the local node_modules.
 */
function getOkiTaskCommand(scope: InstallScope): { command: string; args: string[] } {
  if (scope === "global") {
    try {
      // Get the global npm prefix and construct the bin path
      const npmPrefix = execSync("npm config get prefix", { encoding: "utf-8" }).trim();
      const globalBin = join(npmPrefix, "bin");
      const fullPath = join(globalBin, "oki-task-mcp");
      return { command: fullPath, args: [] };
    } catch {
      // Fallback to npx if we can't determine the path
      return { command: "npx", args: ["-y", "oki-task-mcp"] };
    }
  }
  // For local installs, use npx which will find local node_modules
  return { command: "npx", args: ["-y", "oki-task-mcp"] };
}

function getClaudeConfig(scope: InstallScope): ClaudeMcpServerConfig {
  const { command, args } = getOkiTaskCommand(scope);
  return {
    type: "stdio",
    command,
    args,
  };
}

function getOpencodeConfig(scope: InstallScope): OpencodeMcpServerConfig {
  const { command, args } = getOkiTaskCommand(scope);
  return {
    type: "local",
    command: [command, ...args],
    enabled: true,
  };
}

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
function configureClaudeMcp(config: ClaudeConfig, scope: InstallScope): ClaudeConfig {
  config.mcpServers = config.mcpServers || {};
  config.mcpServers["oki-task"] = getClaudeConfig(scope);
  return config;
}

/**
 * Configure MCP for opencode
 * Config structure: { mcp: { "oki-task": { type: "local", command: [...], enabled: true } } }
 */
function configureOpencodeMcp(config: OpencodeConfig, scope: InstallScope): OpencodeConfig {
  config.mcp = config.mcp || {};
  config.mcp["oki-task"] = getOpencodeConfig(scope);
  return config;
}

export async function configureMcp(
  platform: Platform,
  scope: InstallScope = "global"
): Promise<{ path: string; updated: boolean }> {
  const path = getMcpConfigPath(platform);

  // Ensure directory exists
  await mkdir(dirname(path), { recursive: true });

  // Read existing config
  const config = await readConfigFile(path);

  // Apply platform-specific configuration
  let updatedConfig: McpConfig;
  if (platform === "claude") {
    updatedConfig = configureClaudeMcp(config as ClaudeConfig, scope);
  } else {
    updatedConfig = configureOpencodeMcp(config as OpencodeConfig, scope);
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
