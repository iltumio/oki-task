import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

const STASH_PREFIX = "oki-task-checkpoint";

/**
 * Execute a git command and return stdout
 * @param command - Git command (without 'git' prefix)
 * @param cwd - Working directory (defaults to process.cwd())
 * @returns stdout string or null on error
 */
async function git(
  command: string,
  cwd: string = process.cwd()
): Promise<{ stdout: string; stderr: string } | null> {
  try {
    const result = await execAsync(`git ${command}`, { cwd });
    return result;
  } catch (error) {
    // Git command failed
    return null;
  }
}

/**
 * Check if the current directory is inside a git repository
 */
export async function isGitRepo(cwd?: string): Promise<boolean> {
  const result = await git("rev-parse --is-inside-work-tree", cwd);
  return result?.stdout.trim() === "true";
}

/**
 * Check if there are uncommitted changes (staged or unstaged)
 */
export async function hasUncommittedChanges(cwd?: string): Promise<boolean> {
  const result = await git("status --porcelain", cwd);
  if (!result) return false;
  return result.stdout.trim().length > 0;
}

/**
 * Create a checkpoint by stashing current changes
 * @param taskId - Task ID to include in stash message
 * @returns Stash reference (e.g., "stash@{0}") or null if nothing to stash/not in git repo
 */
export async function createCheckpoint(
  taskId: string,
  cwd?: string
): Promise<{ ref: string; hadChanges: boolean } | null> {
  // Check if in git repo
  if (!(await isGitRepo(cwd))) {
    console.error("[git] Not in a git repository, skipping checkpoint");
    return null;
  }

  // Check if there are changes to stash
  const hasChanges = await hasUncommittedChanges(cwd);

  // Create stash with message (even if no changes, we track this)
  const stashMessage = `${STASH_PREFIX}:${taskId}`;

  if (hasChanges) {
    // Stash all changes including untracked files
    const result = await git(
      `stash push -u -m "${stashMessage}"`,
      cwd
    );

    if (!result) {
      console.error("[git] Failed to create stash");
      return null;
    }

    // Get the stash reference
    const listResult = await git("stash list", cwd);
    if (listResult && listResult.stdout.includes(stashMessage)) {
      // Find the stash index
      const lines = listResult.stdout.trim().split("\n");
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(stashMessage)) {
          return { ref: `stash@{${i}}`, hadChanges: true };
        }
      }
    }

    // Fallback to stash@{0} since we just created it
    return { ref: "stash@{0}", hadChanges: true };
  }

  // No changes to stash, but we still return success
  // This means rollback will be a no-op
  return { ref: "none", hadChanges: false };
}

/**
 * Find a checkpoint stash by task ID
 * @param taskId - Task ID to find
 * @returns Stash reference or null if not found
 */
export async function findCheckpoint(
  taskId: string,
  cwd?: string
): Promise<string | null> {
  const stashMessage = `${STASH_PREFIX}:${taskId}`;
  const listResult = await git("stash list", cwd);

  if (!listResult) return null;

  const lines = listResult.stdout.trim().split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(stashMessage)) {
      return `stash@{${i}}`;
    }
  }

  return null;
}

/**
 * Discard current uncommitted changes
 * This is called before restoring a checkpoint
 */
export async function discardChanges(cwd?: string): Promise<boolean> {
  if (!(await isGitRepo(cwd))) {
    return false;
  }

  // Discard all changes to tracked files
  const checkoutResult = await git("checkout .", cwd);

  // Remove untracked files
  const cleanResult = await git("clean -fd", cwd);

  return checkoutResult !== null && cleanResult !== null;
}

/**
 * Restore from a checkpoint (stash pop)
 * @param taskId - Task ID of the checkpoint to restore
 * @returns true if restored successfully, false otherwise
 */
export async function restoreCheckpoint(
  taskId: string,
  cwd?: string
): Promise<{ success: boolean; message: string }> {
  if (!(await isGitRepo(cwd))) {
    return { success: false, message: "Not in a git repository" };
  }

  // Find the checkpoint stash
  const stashRef = await findCheckpoint(taskId, cwd);

  if (!stashRef) {
    // No checkpoint found - this might be okay if there were no changes
    return {
      success: true,
      message: "No checkpoint found (no changes were stashed)",
    };
  }

  // First, discard current changes
  const discarded = await discardChanges(cwd);
  if (!discarded) {
    return {
      success: false,
      message: "Failed to discard current changes before restore",
    };
  }

  // Pop the stash
  const result = await git(`stash pop ${stashRef}`, cwd);

  if (!result) {
    return {
      success: false,
      message: `Failed to restore checkpoint. You may need to run 'git stash pop' manually.`,
    };
  }

  return { success: true, message: "Checkpoint restored successfully" };
}

/**
 * Discard a checkpoint (stash drop) without restoring
 * Called when a task completes successfully
 * @param taskId - Task ID of the checkpoint to discard
 */
export async function discardCheckpoint(
  taskId: string,
  cwd?: string
): Promise<boolean> {
  if (!(await isGitRepo(cwd))) {
    return true; // Not in git repo, nothing to discard
  }

  const stashRef = await findCheckpoint(taskId, cwd);

  if (!stashRef) {
    return true; // No checkpoint to discard
  }

  const result = await git(`stash drop ${stashRef}`, cwd);
  return result !== null;
}

/**
 * Get git status summary for display
 */
export async function getGitStatus(
  cwd?: string
): Promise<{ inRepo: boolean; hasChanges: boolean; branch?: string } | null> {
  if (!(await isGitRepo(cwd))) {
    return { inRepo: false, hasChanges: false };
  }

  const branchResult = await git("rev-parse --abbrev-ref HEAD", cwd);
  const hasChanges = await hasUncommittedChanges(cwd);

  return {
    inRepo: true,
    hasChanges,
    branch: branchResult?.stdout.trim(),
  };
}
