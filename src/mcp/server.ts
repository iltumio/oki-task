#!/usr/bin/env node
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  listTasksTool,
  getStatusTool,
  testTool,
  startTaskTool,
  completeTaskTool,
  failTaskTool,
  skipTaskTool,
} from "./tools/index.js";
import { VERSION } from "../version.js";

const server = new McpServer({
  name: "oki-task",
  version: VERSION,
});

// Register list_tasks tool
server.tool(
  listTasksTool.name,
  listTasksTool.description,
  {
    filePath: z.string().describe("Path to the task file to parse"),
  },
  async (args) => listTasksTool.handler({ filePath: args.filePath })
);

// Register get_status tool
server.tool(
  getStatusTool.name,
  getStatusTool.description,
  {
    stateDir: z
      .string()
      .optional()
      .describe("Directory containing state files (defaults to .oki-task)"),
  },
  async (args) => getStatusTool.handler({ stateDir: args.stateDir ?? ".oki-task" })
);

// Register start_task tool
server.tool(
  startTaskTool.name,
  startTaskTool.description,
  {
    taskId: z.string().describe("ID of the task to start"),
    stateDir: z
      .string()
      .optional()
      .describe("Directory containing state files (defaults to .oki-task)"),
  },
  async (args) =>
    startTaskTool.handler({
      taskId: args.taskId,
      stateDir: args.stateDir ?? ".oki-task",
    })
);

// Register complete_task tool
server.tool(
  completeTaskTool.name,
  completeTaskTool.description,
  {
    taskId: z.string().describe("ID of the task to mark as completed"),
    summary: z.string().optional().describe("Optional summary of what was accomplished"),
    stateDir: z
      .string()
      .optional()
      .describe("Directory containing state files (defaults to .oki-task)"),
  },
  async (args) =>
    completeTaskTool.handler({
      taskId: args.taskId,
      summary: args.summary,
      stateDir: args.stateDir ?? ".oki-task",
    })
);

// Register fail_task tool
server.tool(
  failTaskTool.name,
  failTaskTool.description,
  {
    taskId: z.string().describe("ID of the task that failed"),
    error: z.string().describe("Description of what went wrong"),
    retriable: z
      .boolean()
      .optional()
      .describe("Whether this task can be retried (default: true)"),
    rollback: z
      .boolean()
      .optional()
      .describe("Whether to rollback changes to pre-task state (default: true)"),
    stateDir: z
      .string()
      .optional()
      .describe("Directory containing state files (defaults to .oki-task)"),
  },
  async (args) =>
    failTaskTool.handler({
      taskId: args.taskId,
      error: args.error,
      retriable: args.retriable ?? true,
      rollback: args.rollback ?? true,
      stateDir: args.stateDir ?? ".oki-task",
    })
);

// Register skip_task tool
server.tool(
  skipTaskTool.name,
  skipTaskTool.description,
  {
    taskId: z.string().describe("ID of the task to skip"),
    reason: z.string().describe("Reason for skipping the task"),
    stateDir: z
      .string()
      .optional()
      .describe("Directory containing state files (defaults to .oki-task)"),
  },
  async (args) =>
    skipTaskTool.handler({
      taskId: args.taskId,
      reason: args.reason,
      stateDir: args.stateDir ?? ".oki-task",
    })
);

// Register test tool
server.tool(testTool.name, testTool.description, async () => testTool.handler({}));

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`oki-task MCP Server v${VERSION} running`);
}

main().catch((error) => {
  console.error("MCP Server error:", error);
  process.exit(1);
});
