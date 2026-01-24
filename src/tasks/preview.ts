import chalk from "chalk";
import { basename } from "path";
import type { ParseResult, Task, TaskFormat } from "./types.js";

/**
 * Gets the status indicator and color for a task.
 */
function getStatusDisplay(task: Task): { indicator: string; color: typeof chalk } {
  switch (task.status) {
    case "completed":
      return { indicator: "[x]", color: chalk.green };
    case "failed":
      return { indicator: "[!]", color: chalk.red };
    case "skipped":
      return { indicator: "[-]", color: chalk.dim };
    case "in-progress":
      return { indicator: "[~]", color: chalk.cyan };
    case "pending":
    default:
      return { indicator: "[ ]", color: chalk.yellow };
  }
}

/**
 * Displays a preview of parsed tasks to the console.
 * @param result - The parse result containing tasks
 * @param source - Path to the source file
 * @param format - The detected format of the source file
 */
export function displayPreview(
  result: ParseResult,
  source: string,
  format: TaskFormat
): void {
  const { tasks, warnings } = result;
  const taskCount = tasks.length;

  // Header
  console.log();
  console.log(chalk.bold(`Found ${taskCount} task${taskCount !== 1 ? "s" : ""}:`));
  console.log();

  // Task list
  for (const task of tasks) {
    const { indicator, color } = getStatusDisplay(task);
    const orderNum = String(task.order).padStart(2, " ");
    const statusSuffix = task.status === "failed" ? chalk.dim(" (failed)") : "";

    console.log(`  ${orderNum}. ${color(indicator)} ${color(task.title)}${statusSuffix}`);
  }

  console.log();

  // Source info
  const fileName = basename(source);
  console.log(chalk.dim(`Source: ${fileName} (${format})`));

  // Warnings
  if (warnings.length > 0) {
    console.log(
      chalk.yellow(`Warnings: ${warnings.length} warning${warnings.length !== 1 ? "s" : ""} during parsing`)
    );
  }

  console.log();
}
