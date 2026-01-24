import type { TaskFormat } from "./types.js";

/**
 * Detect task file format from extension and content.
 * Extension takes precedence, then falls back to content inspection.
 */
export function detectFormat(content: string, filename?: string): TaskFormat {
  // Check file extension first
  if (filename) {
    const ext = filename.toLowerCase().split(".").pop();
    if (ext === "md" || ext === "markdown") return "markdown";
    if (ext === "yaml" || ext === "yml") return "yaml";
    if (ext === "json") return "json";
  }

  // Fall back to content inspection
  const trimmed = content.trim();

  // Frontmatter indicates markdown
  if (trimmed.startsWith("---\n") || trimmed.startsWith("---\r\n")) {
    return "markdown";
  }

  // JSON starts with { or [
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return "json";
  }

  // YAML patterns: key: value or list items
  if (/^[\w-]+:\s/m.test(trimmed) || /^-\s+[\w]/m.test(trimmed)) {
    return "yaml";
  }

  // Default to markdown (most permissive format)
  return "markdown";
}
