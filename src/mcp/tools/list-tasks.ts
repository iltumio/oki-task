import { z } from "zod";
import { readFile } from "node:fs/promises";
import { parseTaskFile, detectFormat } from "../../tasks/index.js";

export const listTasksSchema = z.object({
  filePath: z.string().describe("Path to the task file to parse"),
});

export type ListTasksInput = z.infer<typeof listTasksSchema>;

export const listTasksTool = {
  name: "list_tasks",
  description: "Parse and list tasks from a task file (supports markdown, YAML, JSON formats)",
  inputSchema: listTasksSchema,
  handler: async (input: ListTasksInput) => {
    try {
      const content = await readFile(input.filePath, "utf-8");
      const format = detectFormat(content, input.filePath);
      const result = parseTaskFile(content, format);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              tasks: result.tasks,
              format,
              warnings: result.warnings,
            }, null, 2),
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[list_tasks] Error parsing ${input.filePath}: ${message}`);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              error: message,
              tasks: [],
              warnings: [],
            }, null, 2),
          },
        ],
        isError: true,
      };
    }
  },
};
