import matter from "gray-matter";
import type { ParseResult, Task } from "../types.js";

/**
 * Parse task list from markdown content.
 * Supports GitHub checkboxes, plain lists, and numbered lists.
 */
export function parseMarkdownTasks(content: string): ParseResult {
  const warnings: string[] = [];
  const tasks: Task[] = [];

  // Extract frontmatter and content
  const { data: metadata, content: body } = matter(content);

  const lines = body.split("\n");
  let order = 0;

  for (const line of lines) {
    const trimmed = line.trim();

    // GitHub checkbox: - [ ] or - [x]
    const checkboxMatch = trimmed.match(/^[-*]\s*\[([ xX])\]\s+(.+)$/);
    if (checkboxMatch) {
      order++;
      const isCompleted = checkboxMatch[1].toLowerCase() === "x";
      tasks.push({
        id: `task-${order}`,
        title: checkboxMatch[2].trim(),
        status: isCompleted ? "completed" : "pending",
        order,
      });
      continue;
    }

    // Plain list item: - or *
    const plainListMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (plainListMatch) {
      order++;
      tasks.push({
        id: `task-${order}`,
        title: plainListMatch[1].trim(),
        status: "pending",
        order,
      });
      continue;
    }

    // Numbered list: 1. or 1)
    const numberedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (numberedMatch) {
      order++;
      tasks.push({
        id: `task-${order}`,
        title: numberedMatch[1].trim(),
        status: "pending",
        order,
      });
      continue;
    }
  }

  if (tasks.length === 0 && body.trim().length > 0) {
    warnings.push("No tasks found in markdown content");
  }

  return { tasks, metadata, warnings };
}
