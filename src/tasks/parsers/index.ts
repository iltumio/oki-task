import type { ParseResult, TaskFormat } from "../types.js";
import { parseMarkdownTasks } from "./markdown.js";
import { parseYamlTasks } from "./yaml.js";
import { parseJsonTasks } from "./json.js";

// Re-export individual parsers
export { parseMarkdownTasks } from "./markdown.js";
export { parseYamlTasks } from "./yaml.js";
export { parseJsonTasks } from "./json.js";

/**
 * Normalize content for cross-platform compatibility.
 * Strips BOM and normalizes line endings.
 */
function normalizeContent(content: string): string {
  // Strip UTF-8 BOM
  let normalized = content.replace(/^\uFEFF/, "");
  // Normalize line endings to LF
  normalized = normalized.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return normalized;
}

/**
 * Parse a task file based on its format.
 * Normalizes content before parsing.
 */
export function parseTaskFile(content: string, format: TaskFormat): ParseResult {
  const normalized = normalizeContent(content);

  switch (format) {
    case "markdown":
      return parseMarkdownTasks(normalized);
    case "yaml":
      return parseYamlTasks(normalized);
    case "json":
      return parseJsonTasks(normalized);
    default: {
      const _exhaustive: never = format;
      throw new Error(`Unknown format: ${format}`);
    }
  }
}
