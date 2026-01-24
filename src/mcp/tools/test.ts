import { z } from "zod";

export const testSchema = z.object({});

export type TestInput = z.infer<typeof testSchema>;

export const testTool = {
  name: "test",
  description: "Verify oki-task installation is working correctly",
  inputSchema: testSchema,
  handler: async (_input: TestInput) => {
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({
            status: "ok",
            version: "0.1.0",
            message: "oki-task is working correctly",
          }, null, 2),
        },
      ],
    };
  },
};
