import type { Task, TaskStatus, ValidationResult } from "./types.js";

const VALID_STATUSES: TaskStatus[] = [
  "pending",
  "in-progress",
  "completed",
  "failed",
  "skipped",
];

/**
 * Validates an array of tasks for correctness.
 * @param tasks - The tasks to validate
 * @returns Validation result with errors and warnings
 */
export function validateTasks(tasks: Task[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check: At least one task exists
  if (tasks.length === 0) {
    errors.push("No tasks found. Task file must contain at least one task.");
    return { valid: false, errors, warnings };
  }

  // Track IDs for duplicate detection
  const seenIds = new Set<string>();

  for (const task of tasks) {
    // Check: Non-empty title
    if (!task.title || task.title.trim() === "") {
      errors.push(`Task "${task.id}" has an empty title.`);
    }

    // Check: Duplicate IDs
    if (seenIds.has(task.id)) {
      errors.push(`Duplicate task ID found: "${task.id}".`);
    }
    seenIds.add(task.id);

    // Check: Valid status
    if (!VALID_STATUSES.includes(task.status)) {
      errors.push(
        `Task "${task.id}" has invalid status "${task.status}". ` +
          `Valid values: ${VALID_STATUSES.join(", ")}.`
      );
    }

    // Warning: Task with order 0 or negative
    if (task.order <= 0) {
      warnings.push(
        `Task "${task.id}" has order ${task.order}. Tasks should have positive order values.`
      );
    }

    // Warning: Very long title
    if (task.title && task.title.length > 200) {
      warnings.push(
        `Task "${task.id}" has a very long title (${task.title.length} chars). Consider using description for details.`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
