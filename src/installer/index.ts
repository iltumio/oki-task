import chalk from "chalk";
import { writeCommandFile } from "./writer.js";
import { configureMcp } from "./mcp-config.js";
import { detectExisting } from "./detect.js";
import { promptUpdate } from "../cli/prompts.js";
import type { InstallConfig, Platform } from "../cli/types.js";

const PLATFORM_NAMES: Record<Platform, string> = {
  claude: "Claude Code",
  opencode: "opencode",
};

export async function install(config: InstallConfig): Promise<boolean> {
  // Check for existing installation
  const existing = await detectExisting(config);

  if (existing.hasExisting) {
    console.log(chalk.yellow("\nExisting installation detected:"));
    for (const file of existing.commandFiles) {
      console.log(chalk.dim(`  - ${file}`));
    }
    for (const file of existing.mcpConfigs) {
      console.log(chalk.dim(`  - ${file} (MCP config)`));
    }
    console.log();

    const shouldUpdate = await promptUpdate();
    if (!shouldUpdate) {
      console.log(chalk.dim("Installation cancelled."));
      return false;
    }
  }

  console.log(chalk.dim("\nInstalling...\n"));

  // Install for each platform
  for (const platform of config.platforms) {
    const name = PLATFORM_NAMES[platform];

    // Write command file
    const cmdResult = await writeCommandFile(platform, config.scope);
    console.log(chalk.green(`  ✓ Created command file for ${name}`));
    console.log(chalk.dim(`    ${cmdResult.path}`));

    // Configure MCP
    const mcpResult = await configureMcp(platform, config.scope);
    console.log(chalk.green(`  ✓ Configured MCP server for ${name}`));
    console.log(chalk.dim(`    ${mcpResult.path}`));

    console.log();
  }

  // Success message
  console.log(chalk.bold.green("Done!"));
  
  if (config.scope === "global") {
    console.log(chalk.dim(`\nMake sure oki-task is installed globally:`));
    console.log(chalk.cyan(`  npm install -g oki-task\n`));
  } else {
    console.log(chalk.dim(`\nMake sure oki-task is in your project dependencies:`));
    console.log(chalk.cyan(`  npm install --save-dev oki-task\n`));
  }
  
  console.log(chalk.dim(`Then restart your editor and run ${chalk.cyan("/oki-task test")}\n`));

  return true;
}
