import { z } from "zod";
import { loadState } from "../../tasks/index.js";

export const getStatusSchema = z.object({
  stateDir: z
    .string()
    .optional()
    .default(".oki-task")
    .describe("Directory containing state files (defaults to .oki-task)"),
});

export type GetStatusInput = z.infer<typeof getStatusSchema>;

export const getStatusTool = {
  name: "get_status",
  description:
    "Get current task execution status including progress indicator and per-task status",
  inputSchema: getStatusSchema,
  handler: async (input: GetStatusInput) => {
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
                  status: "no_state",
                  message:
                    "No execution state found. Use list_tasks to load a task file first.",
                },
                null,
                2
              ),
            },
          ],
        };
      }

      // Calculate statistics
      const totalTasks = state.tasks.length;
      const pendingTasks = state.tasks.filter(
        (t) => t.status === "pending"
      ).length;
      const inProgressTask = state.tasks.find(
        (t) => t.status === "in-progress"
      );
      const completedTasks = state.tasks.filter(
        (t) => t.status === "completed"
      ).length;
      const failedTasks = state.tasks.filter(
        (t) => t.status === "failed"
      ).length;
      const skippedTasks = state.tasks.filter(
        (t) => t.status === "skipped"
      ).length;

      // Determine execution status
      let executionStatus: string;
      if (state.execution.completedAt) {
        executionStatus = "completed";
      } else if (inProgressTask) {
        executionStatus = "running";
      } else if (state.execution.startedAt && pendingTasks > 0) {
        executionStatus = "paused";
      } else if (pendingTasks === totalTasks) {
        executionStatus = "not_started";
      } else {
        executionStatus = "idle";
      }

      // Build task summary
      const taskSummary = state.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        ...(t.error && { error: t.error }),
        ...(t.skipReason && { skipReason: t.skipReason }),
        ...(t.retriable !== undefined && { retriable: t.retriable }),
      }));

      // Build response
      const response: Record<string, unknown> = {
        executionStatus,
        progress: {
          total: totalTasks,
          completed: completedTasks,
          failed: failedTasks,
          skipped: skippedTasks,
          pending: pendingTasks,
          inProgress: inProgressTask ? 1 : 0,
        },
        progressText: `${completedTasks} of ${totalTasks} tasks completed`,
      };

      if (inProgressTask) {
        const currentTaskNumber = completedTasks + failedTasks + skippedTasks + 1;
        response.currentTask = {
          number: currentTaskNumber,
          of: totalTasks,
          id: inProgressTask.id,
          title: inProgressTask.title,
        };
        response.progressText = `Task ${currentTaskNumber} of ${totalTasks} in progress`;
      }

      // Add next action suggestion
      if (executionStatus === "not_started") {
        const firstTask = state.tasks[0];
        response.nextAction = `Start execution with start_task using taskId "${firstTask.id}"`;
      } else if (executionStatus === "paused" || executionStatus === "idle") {
        const nextPending = state.tasks.find((t) => t.status === "pending");
        if (nextPending) {
          response.nextAction = `Continue with start_task using taskId "${nextPending.id}"`;
        }
      } else if (executionStatus === "completed") {
        response.nextAction = "All tasks processed. Review the summary below.";
      }

      response.tasks = taskSummary;

      // Add timing info
      if (state.execution.startedAt) {
        response.startedAt = state.execution.startedAt;
      }
      if (state.execution.completedAt) {
        response.completedAt = state.execution.completedAt;
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(response, null, 2),
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[get_status] Error loading state: ${message}`);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                status: "error",
                message,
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
