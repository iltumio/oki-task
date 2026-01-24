import prompts from "prompts";
import type { InstallScope, Platform, InstallConfig } from "./types.js";

export async function promptScope(): Promise<InstallScope> {
  const response = await prompts({
    type: "select",
    name: "scope",
    message: "Install scope:",
    choices: [
      { title: "Global (~/.config)", description: "Available in all projects", value: "global" },
      { title: "Per-project (.claude/.opencode)", description: "This project only", value: "local" },
    ],
  });

  if (!response.scope) {
    process.exit(0);
  }

  return response.scope;
}

export async function promptPlatforms(): Promise<Platform[]> {
  const response = await prompts({
    type: "multiselect",
    name: "platforms",
    message: "Install for which platforms?",
    choices: [
      { title: "Claude Code", value: "claude", selected: true },
      { title: "opencode", value: "opencode", selected: true },
    ],
    min: 1,
    hint: "- Space to select. Enter to submit",
  });

  if (!response.platforms || response.platforms.length === 0) {
    process.exit(0);
  }

  return response.platforms;
}

export async function promptUpdate(): Promise<boolean> {
  const response = await prompts({
    type: "confirm",
    name: "update",
    message: "oki-task is already installed. Update?",
    initial: true,
  });

  return response.update ?? false;
}

export async function getInstallConfig(options: {
  global?: boolean;
  local?: boolean;
  claude?: boolean;
  opencode?: boolean;
}): Promise<InstallConfig> {
  // Determine scope
  let scope: InstallScope;
  if (options.global) {
    scope = "global";
  } else if (options.local) {
    scope = "local";
  } else {
    scope = await promptScope();
  }

  // Determine platforms
  let platforms: Platform[];
  if (options.claude || options.opencode) {
    platforms = [];
    if (options.claude) platforms.push("claude");
    if (options.opencode) platforms.push("opencode");
  } else {
    platforms = await promptPlatforms();
  }

  return { scope, platforms };
}
