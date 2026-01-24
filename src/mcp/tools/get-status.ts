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
  description: "Get current task execution status from the state file",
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
              text: JSON.stringify({
                status: "no_state",
                message: "No execution state found",
              }, null, 2),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(state, null, 2),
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
            text: JSON.stringify({
              status: "error",
              message,
            }, null, 2),
          },
        ],
        isError: true,
      };
    }
  },
};
