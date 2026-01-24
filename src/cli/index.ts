#!/usr/bin/env node

import { Command } from "commander";
import { installCommand } from "./install.js";
import { registerTaskCommands } from "./commands/tasks.js";

const program = new Command();

program
  .name("oki-task")
  .description("Batch task executor for AI coding assistants")
  .version("0.1.0");

// Install command
program
  .command("install")
  .description("Install oki-task for Claude Code and/or opencode")
  .option("--global", "Install globally in ~/.config")
  .option("--local", "Install in current project")
  .option("--claude", "Install for Claude Code")
  .option("--opencode", "Install for opencode")
  .action(installCommand);

// Task commands: <file> and init
registerTaskCommands(program);

program.parse();
