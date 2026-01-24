import { Command } from "commander";
import { readFile, writeFile, mkdir } from "fs/promises";
import { dirname, resolve, basename } from "path";
import chalk from "chalk";
import prompts from "prompts";

import {
  detectFormat,
  parseTaskFile,
  validateTasks,
  displayPreview,
  initStateDir,
  saveState,
  loadState,
  createInitialState,
  computeHash,
  type TaskFormat,
} from "../../tasks/index.js";

/**
 * Display validation errors to the console.
 */
function displayErrors(errors: string[]): void {
  console.log();
  console.log(chalk.red.bold("Validation Errors:"));
  for (const error of errors) {
    console.log(chalk.red(`  ✗ ${error}`));
  }
  console.log();
}

/**
 * Display validation warnings to the console.
 */
function displayWarnings(warnings: string[]): void {
  console.log();
  console.log(chalk.yellow.bold("Warnings:"));
  for (const warning of warnings) {
    console.log(chalk.yellow(`  ⚠ ${warning}`));
  }
  console.log();
}

/**
 * Handle existing state - prompt for resume or fresh start.
 * @returns true if should resume, false if should start fresh
 */
async function handleExistingState(
  stateDir: string,
  currentHash: string
): Promise<{ resume: boolean; state: Awaited<ReturnType<typeof loadState>> }> {
  const existingState = await loadState(stateDir);

  if (!existingState) {
    return { resume: false, state: null };
  }

  // Check if there's an incomplete execution
  const hasProgress =
    existingState.execution.currentTaskIndex !== undefined &&
    existingState.execution.currentTaskIndex > 0;

  if (!hasProgress) {
    // No execution progress, just overwrite
    return { resume: false, state: existingState };
  }

  // Check if source file changed
  const sourceChanged = existingState.source.hash !== currentHash;

  if (sourceChanged) {
    console.log();
    console.log(
      chalk.yellow("⚠ Source file has changed since last run.")
    );
  }

  // Find current task position
  const completedCount = existingState.execution.currentTaskIndex ?? 0;
  const totalTasks = existingState.tasks.length;

  console.log();
  console.log(
    chalk.cyan(`Found existing progress: ${completedCount}/${totalTasks} tasks completed.`)
  );

  const response = await prompts({
    type: "select",
    name: "action",
    message: "What would you like to do?",
    choices: [
      {
        title: `Resume from task ${completedCount + 1}`,
        description: "Continue where you left off",
        value: "resume",
      },
      {
        title: "Start fresh",
        description: "Reset and start from the beginning",
        value: "fresh",
      },
    ],
  });

  if (!response.action) {
    process.exit(0);
  }

  return {
    resume: response.action === "resume",
    state: response.action === "resume" ? existingState : null,
  };
}

/**
 * Process a task file (shared logic for file and init commands).
 */
async function processTaskFile(
  content: string,
  sourceFile: string,
  format: TaskFormat
): Promise<void> {
  // Parse the task file
  const parseResult = parseTaskFile(content, format);

  // Validate tasks
  const validation = validateTasks(parseResult.tasks);

  // Display warnings if any
  if (validation.warnings.length > 0) {
    displayWarnings(validation.warnings);
  }

  // If validation errors, display and exit
  if (!validation.valid) {
    displayErrors(validation.errors);
    process.exit(1);
  }

  // Determine base directory for state (directory containing source file)
  const baseDir = dirname(resolve(sourceFile));
  const stateDir = await initStateDir(baseDir);

  // Compute hash for change detection
  const contentHash = computeHash(content);

  // Check for existing state
  const { resume, state: existingState } = await handleExistingState(
    stateDir,
    contentHash
  );

  // Display preview
  displayPreview(parseResult, sourceFile, format);

  // Create or update state
  let state;
  if (resume && existingState) {
    // Keep existing state, just update parsedAt
    state = existingState;
    state.source.parsedAt = new Date().toISOString();
    state.source.hash = contentHash;
  } else {
    // Create fresh state
    state = createInitialState(
      resolve(sourceFile),
      format,
      content,
      parseResult.tasks
    );
  }

  // Save state
  await saveState(stateDir, state);

  // Summary
  const pendingCount = state.tasks.filter((t) => t.status === "pending").length;
  const completedCount = state.tasks.filter(
    (t) => t.status === "completed"
  ).length;

  console.log(chalk.dim(`State saved to: ${stateDir}/state.json`));
  console.log(
    chalk.dim(`Tasks: ${pendingCount} pending, ${completedCount} completed`)
  );
  console.log();
  console.log(
    chalk.green.bold("Ready to execute. Run `oki-task run` to begin.")
  );
  console.log();
}

/**
 * Handle the file command: oki-task <file>
 */
async function handleFileCommand(file: string): Promise<void> {
  const filePath = resolve(file);

  // Read file
  let content: string;
  try {
    content = await readFile(filePath, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      console.log();
      console.log(chalk.red(`Error: File not found: ${filePath}`));
      console.log();
      process.exit(1);
    }
    throw error;
  }

  // Detect format
  const format = detectFormat(content, basename(filePath));

  console.log();
  console.log(chalk.bold(`Parsing ${basename(filePath)} (${format})...`));

  await processTaskFile(content, filePath, format);
}

/**
 * Handle the init command: oki-task init
 */
async function handleInitCommand(): Promise<void> {
  console.log();
  console.log(chalk.bold("oki-task interactive mode"));
  console.log(chalk.dim("Paste your task list below."));
  console.log(chalk.dim("Press Enter twice when done.\n"));

  // Use prompts for multiline input
  const response = await prompts({
    type: "text",
    name: "tasks",
    message: "Task list:",
    validate: (value: string) =>
      value.trim().length > 0 ? true : "Please enter at least one task",
  });

  if (!response.tasks) {
    process.exit(0);
  }

  const content = response.tasks;

  // Detect format from content (no filename)
  const format = detectFormat(content);

  console.log();
  console.log(chalk.bold(`Detected format: ${format}`));

  // Create state directory in current working directory
  const stateDir = await initStateDir(process.cwd());

  // Save the pasted content to .oki-task/tasks.md as canonical source
  const canonicalFile = `${stateDir}/tasks.md`;
  await writeFile(canonicalFile, content, "utf-8");
  console.log(chalk.dim(`Saved task list to: ${canonicalFile}`));

  await processTaskFile(content, canonicalFile, format);
}

/**
 * Register task-related commands with the CLI program.
 */
export function registerTaskCommands(program: Command): void {
  // Default command: oki-task <file>
  program
    .argument("[file]", "Task file to parse (markdown, YAML, or JSON)")
    .action(async (file: string | undefined) => {
      if (file) {
        await handleFileCommand(file);
      } else {
        // Show help if no file and no subcommand
        program.help();
      }
    });

  // Init command: oki-task init
  program
    .command("init")
    .description("Initialize tasks by pasting a task list interactively")
    .action(handleInitCommand);
}
