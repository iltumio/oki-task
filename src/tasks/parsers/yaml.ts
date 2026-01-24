import { parse as parseYaml } from "yaml";
import type { ParseResult, Task, TaskStatus } from "../types.js";

interface RawTask {
  id?: string;
  title?: string;
  name?: string;
  description?: string;
  status?: string;
  [key: string]: unknown;
}

const VALID_STATUSES: TaskStatus[] = ["pending", "in-progress", "completed", "failed", "skipped"];

function isValidStatus(status: unknown): status is TaskStatus {
  return typeof status === "string" && VALID_STATUSES.includes(status as TaskStatus);
}

/**
 * Parse task list from YAML content.
 * Handles both array at root and object with `tasks` key.
 */
export function parseYamlTasks(content: string): ParseResult {
  const warnings: string[] = [];
  const tasks: Task[] = [];

  let parsed: unknown;
  try {
    parsed = parseYaml(content);
  } catch (error) {
    warnings.push(`YAML parse error: ${error instanceof Error ? error.message : String(error)}`);
    return { tasks, metadata: {}, warnings };
  }

  let rawTasks: RawTask[] = [];
  let metadata: Record<string, unknown> = {};

  // Handle array at root
  if (Array.isArray(parsed)) {
    rawTasks = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    // Look for tasks key
    if (Array.isArray(obj.tasks)) {
      rawTasks = obj.tasks;
      // Rest is metadata
      const { tasks: _, ...rest } = obj;
      metadata = rest;
    } else {
      warnings.push("YAML object does not contain a tasks array");
      return { tasks, metadata: obj, warnings };
    }
  } else {
    warnings.push("YAML content is not an array or object");
    return { tasks, metadata: {}, warnings };
  }

  // Normalize task objects
  let order = 0;
  for (const raw of rawTasks) {
    if (!raw || typeof raw !== "object") {
      warnings.push(`Skipping invalid task at index ${order}`);
      continue;
    }

    order++;
    const title = raw.title || raw.name;
    if (!title || typeof title !== "string") {
      warnings.push(`Task at index ${order} missing title/name`);
      continue;
    }

    const { id, title: _, name: __, description, status, ...rest } = raw;

    tasks.push({
      id: typeof id === "string" ? id : `task-${order}`,
      title,
      description: typeof description === "string" ? description : undefined,
      status: isValidStatus(status) ? status : "pending",
      order,
      metadata: Object.keys(rest).length > 0 ? rest : undefined,
    });
  }

  return { tasks, metadata, warnings };
}
