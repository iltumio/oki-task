#!/usr/bin/env node
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { listTasksTool, getStatusTool, testTool } from "./tools/index.js";

const server = new McpServer({
  name: "oki-task",
  version: "0.1.0",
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
    stateDir: z.string().optional().describe("Directory containing state files (defaults to .oki-task)"),
  },
  async (args) => getStatusTool.handler({ stateDir: args.stateDir ?? ".oki-task" })
);

// Register test tool
server.tool(
  testTool.name,
  testTool.description,
  async () => testTool.handler({})
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("oki-task MCP Server v0.1.0 running");
}

main().catch((error) => {
  console.error("MCP Server error:", error);
  process.exit(1);
});
