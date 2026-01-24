import { access } from "fs/promises";
import { getCommandPath, getMcpConfigPath } from "./config.js";
import type { InstallConfig, Platform } from "../cli/types.js";
import type { DetectionResult } from "./types.js";

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function detectExisting(
  config: InstallConfig
): Promise<DetectionResult> {
  const commandFiles: string[] = [];
  const mcpConfigs: string[] = [];

  for (const platform of config.platforms) {
    const commandPath = getCommandPath(platform, config.scope);
    if (await fileExists(commandPath)) {
      commandFiles.push(commandPath);
    }

    // Check MCP config for oki-task entry
    const mcpPath = getMcpConfigPath(platform);
    if (await fileExists(mcpPath)) {
      try {
        const { readFile } = await import("fs/promises");
        const content = await readFile(mcpPath, "utf-8");
        const parsed = JSON.parse(content);
        // Claude uses mcpServers, opencode uses mcp at root level
        const hasOkiTask =
          parsed.mcpServers?.["oki-task"] || parsed.mcp?.["oki-task"];
        if (hasOkiTask) {
          mcpConfigs.push(mcpPath);
        }
      } catch {
        // Ignore parse errors
      }
    }
  }

  return {
    hasExisting: commandFiles.length > 0 || mcpConfigs.length > 0,
    commandFiles,
    mcpConfigs,
  };
}
