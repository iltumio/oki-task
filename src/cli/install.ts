import chalk from "chalk";

export interface InstallOptions {
  global?: boolean;
  local?: boolean;
  claude?: boolean;
  crush?: boolean;
}

export async function installCommand(options: InstallOptions): Promise<void> {
  console.log(chalk.bold("\noki-task installer v0.1.0\n"));
  
  // Placeholder - will be implemented in Task 2
  console.log("Options:", options);
  console.log("\nInstall command placeholder - implementation coming in Task 2");
}
