import { mkdir, readFile, writeFile, rename } from "fs/promises";
import { createHash } from "crypto";
import { join } from "path";
import type { Task, TaskFormat, TaskState } from "./types.js";

const STATE_DIR_NAME = ".oki-task";
const STATE_FILE_NAME = "state.json";

/**
 * Creates the .oki-task directory in the specified base directory.
 * @param baseDir - The base directory where .oki-task will be created
 * @returns The full path to the state directory
 */
export async function initStateDir(baseDir: string): Promise<string> {
  const stateDir = join(baseDir, STATE_DIR_NAME);
  await mkdir(stateDir, { recursive: true });
  return stateDir;
}

/**
 * Atomically saves state to disk.
 * Uses write-to-temp-then-rename pattern to prevent corruption on crash.
 * @param stateDir - The .oki-task directory path
 * @param state - The TaskState to persist
 */
export async function saveState(
  stateDir: string,
  state: TaskState
): Promise<void> {
  const statePath = join(stateDir, STATE_FILE_NAME);
  const tempPath = join(stateDir, `state.${Date.now()}.tmp`);

  // Write to temp file first
  const content = JSON.stringify(state, null, 2);
  await writeFile(tempPath, content, "utf-8");

  // Atomic rename - this is the crash-safe part
  await rename(tempPath, statePath);
}

/**
 * Loads state from disk.
 * @param stateDir - The .oki-task directory path
 * @returns The TaskState if exists, null if not found
 * @throws On read errors other than file not found
 */
export async function loadState(stateDir: string): Promise<TaskState | null> {
  const statePath = join(stateDir, STATE_FILE_NAME);

  try {
    const content = await readFile(statePath, "utf-8");
    return JSON.parse(content) as TaskState;
  } catch (error) {
    // File doesn't exist yet - that's okay
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    // Other errors should propagate (corruption, permission issues, etc.)
    throw error;
  }
}

/**
 * Computes a SHA-256 hash of content for change detection.
 * @param content - The content to hash
 * @returns First 16 characters of the hex digest
 */
export function computeHash(content: string): string {
  return createHash("sha256").update(content).digest("hex").substring(0, 16);
}

/**
 * Creates an initial TaskState object.
 * @param sourceFile - Path to the source task file
 * @param format - The detected format of the task file
 * @param content - Raw content of the task file (for hashing)
 * @param tasks - Parsed tasks array
 * @returns A new TaskState object
 */
export function createInitialState(
  sourceFile: string,
  format: TaskFormat,
  content: string,
  tasks: Task[]
): TaskState {
  return {
    version: 1,
    source: {
      file: sourceFile,
      format,
      hash: computeHash(content),
      parsedAt: new Date().toISOString(),
    },
    tasks,
    execution: {},
  };
}
