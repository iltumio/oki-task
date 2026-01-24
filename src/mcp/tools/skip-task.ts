import { z } from "zod";
import { loadState, saveState } from "../../tasks/index.js";

export const skipTaskSchema = z.object({
  taskId: z.string().describe("ID of the task to skip"),
  reason: z.string().describe("Reason for skipping the task"),
  stateDir: z
    .string()
    .optional()
    .default(".oki-task")
    .describe("Directory containing state files (defaults to .oki-task)"),
});

export type SkipTaskInput = z.infer<typeof skipTaskSchema>;

export const skipTaskTool = {
  name: "skip_task",
  description:
    "Skip a task. Records the reason and moves to the next pending task.",
  inputSchema: skipTaskSchema,
  handler: async (input: SkipTaskInput) => {
    try {
      const stateDir = input.stateDir || ".oki-task";
      const state = await loadState(stateDir);

      if (!state) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  success: false,
                  error: "No task state found.",
                },
                null,
                2
              ),
            },
          ],
          isError: true,
        };
      }

      // Find the task
      const task = state.tasks.find((t) => t.id === input.taskId);
      if (!task) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  success: false,
                  error: `Task "${input.taskId}" not found`,
                },
                null,
                2
              ),
            },
          ],
          isError: true,
        };
      }

      // Validate state transition - can skip pending or failed tasks
      if (task.status !== "pending" && task.status !== "failed") {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  success: false,
                  error: `Cannot skip task "${input.taskId}" - current status is "${task.status}". Only pending or failed tasks can be skipped.`,
                },
                null,
                2
              ),
            },
          ],
          isError: true,
        };
      }

      // Update task status
      task.status = "skipped";
      task.skipReason = input.reason;
      task.completedAt = new Date().toISOString();

      // Clear current task if this was in progress
      if (state.execution.currentTaskIndex !== undefined) {
        const currentTask = state.tasks[state.execution.currentTaskIndex];
        if (currentTask?.id === input.taskId) {
          state.execution.currentTaskIndex = undefined;
        }
      }

      // Save state
      await saveState(stateDir, state);

      // Find next pending task
      const nextTask = state.tasks.find((t) => t.status === "pending");

      // Check if all tasks are done
      const allDone = !nextTask;
      if (allDone) {
        state.execution.completedAt = new Date().toISOString();
        await saveState(stateDir, state);
      }

      // Calculate progress
      const totalTasks = state.tasks.length;
      const completedTasks = state.tasks.filter(
        (t) => t.status === "completed"
      ).length;
      const failedTasks = state.tasks.filter(
        (t) => t.status === "failed"
      ).length;
      const skippedTasks = state.tasks.filter(
        (t) => t.status === "skipped"
      ).length;

      if (allDone) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  success: true,
                  message: `Task "${task.title}" skipped. All tasks processed.`,
                  reason: input.reason,
                  summary: {
                    total: totalTasks,
                    completed: completedTasks,
                    failed: failedTasks,
                    skipped: skippedTasks,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: `Task "${task.title}" skipped.`,
                reason: input.reason,
                progress: `${completedTasks} completed, ${failedTasks} failed, ${skippedTasks} skipped of ${totalTasks} tasks`,
                nextTask: {
                  id: nextTask.id,
                  title: nextTask.title,
                  description: nextTask.description,
                },
                instruction: `Next: Use start_task with taskId "${nextTask.id}" to begin the next task.`,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[skip_task] Error: ${message}`);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: false,
                error: message,
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }
  },
};
