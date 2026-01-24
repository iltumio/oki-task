import chalk from "chalk";
import { getInstallConfig } from "./prompts.js";
import type { InstallConfig } from "./types.js";

export interface InstallOptions {
  global?: boolean;
  local?: boolean;
  claude?: boolean;
  crush?: boolean;
}

export async function installCommand(options: InstallOptions): Promise<void> {
  console.log(chalk.bold("\noki-task installer v0.1.0\n"));

  // Get install configuration (interactive or from flags)
  const config = await getInstallConfig(options);

  console.log(chalk.dim("\nConfiguration:"));
  console.log(chalk.dim(`  Scope: ${config.scope}`));
  console.log(chalk.dim(`  Platforms: ${config.platforms.join(", ")}`));

  // Placeholder for actual installation - will be implemented in Tasks 3-5
  console.log(chalk.yellow("\n[Installation logic coming in Tasks 3-5]"));
}
