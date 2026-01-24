import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname } from "path";
import { getMcpConfigPath } from "./config.js";
import type { Platform, InstallConfig } from "../cli/types.js";

interface McpServerConfig {
  command: string;
  args: string[];
}

interface McpConfig {
  mcpServers?: Record<string, McpServerConfig>;
  [key: string]: unknown;
}

const OKI_TASK_MCP_CONFIG: McpServerConfig = {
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

export async function configureMcp(
  platform: Platform
): Promise<{ path: string; updated: boolean }> {
  const path = getMcpConfigPath(platform);

  // Ensure directory exists
  await mkdir(dirname(path), { recursive: true });

  // Read existing config
  const config = await readConfigFile(path);

  // Add or update oki-task entry
  config.mcpServers = config.mcpServers || {};
  config.mcpServers["oki-task"] = OKI_TASK_MCP_CONFIG;

  // Write back
  await writeFile(path, JSON.stringify(config, null, 2) + "\n", "utf-8");

  return { path, updated: true };
}

export async function configureMcpForPlatforms(
  config: InstallConfig
): Promise<void> {
  for (const platform of config.platforms) {
    await configureMcp(platform);
  }
}
