import { mkdir, writeFile } from "fs/promises";
import { dirname } from "path";
import { CLAUDE_COMMAND_TEMPLATE } from "./templates/claude-command.js";
import { OPENCODE_COMMAND_TEMPLATE } from "./templates/opencode-command.js";
import { getCommandPath } from "./config.js";
import type { Platform } from "../cli/types.js";
import type { InstallConfig } from "../cli/types.js";

const TEMPLATES: Record<Platform, string> = {
  claude: CLAUDE_COMMAND_TEMPLATE,
  opencode: OPENCODE_COMMAND_TEMPLATE,
};

export async function writeCommandFile(
  platform: Platform,
  scope: InstallConfig["scope"]
): Promise<{ path: string; created: boolean }> {
  const path = getCommandPath(platform, scope);
  const template = TEMPLATES[platform];

  // Ensure directory exists
  await mkdir(dirname(path), { recursive: true });

  // Write the command file
  await writeFile(path, template, "utf-8");

  return { path, created: true };
}

export async function writeCommandFiles(config: InstallConfig): Promise<void> {
  for (const platform of config.platforms) {
    await writeCommandFile(platform, config.scope);
  }
}
