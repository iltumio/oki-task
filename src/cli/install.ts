import chalk from "chalk";
import { getInstallConfig } from "./prompts.js";
import { install } from "../installer/index.js";
import { VERSION } from "../version.js";

export interface InstallOptions {
  global?: boolean;
  local?: boolean;
  claude?: boolean;
  opencode?: boolean;
}

export async function installCommand(options: InstallOptions): Promise<void> {
  console.log(chalk.bold(`\noki-task installer v${VERSION}\n`));

  // Get install configuration (interactive or from flags)
  const config = await getInstallConfig(options);

  console.log(chalk.dim("Configuration:"));
  console.log(chalk.dim(`  Scope: ${config.scope}`));
  console.log(chalk.dim(`  Platforms: ${config.platforms.join(", ")}`));

  // Run installation
  await install(config);
}
