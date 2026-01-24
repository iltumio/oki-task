import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { listTasksTool } from "../../src/mcp/tools/list-tasks.js";
import { getStatusTool } from "../../src/mcp/tools/get-status.js";
import { testTool } from "../../src/mcp/tools/test.js";
import { saveState, createInitialState, initStateDir } from "../../src/tasks/index.js";

const FIXTURES_DIR = "tests/fixtures";
const TEMP_STATE_DIR = "tests/mcp/.test-state";

describe("MCP Tools Integration", () => {
  describe("test tool", () => {
    it("returns success status with version", async () => {
      const result = await testTool.handler({});

      expect(result.content).toHaveLength(1);
      expect(result.content[0].type).toBe("text");

      const data = JSON.parse(result.content[0].text);
      expect(data.status).toBe("ok");
      expect(data.version).toBe("0.1.0");
      expect(data.message).toBe("oki-task is working correctly");
    });

    it("has correct tool metadata", () => {
      expect(testTool.name).toBe("test");
      expect(testTool.description).toContain("oki-task");
    });
  });

  describe("list_tasks tool", () => {
    it("parses markdown task file", async () => {
      const result = await listTasksTool.handler({
        filePath: join(FIXTURES_DIR, "tasks.md"),
      });

      expect(result.content).toHaveLength(1);
      const data = JSON.parse(result.content[0].text);

      expect(data.format).toBe("markdown");
      expect(data.tasks).toHaveLength(4);
      expect(data.tasks[0].title).toBe("First task to complete");
      expect(data.tasks[0].status).toBe("pending");
      expect(data.tasks[2].status).toBe("completed");
    });

    it("parses YAML task file", async () => {
      const result = await listTasksTool.handler({
        filePath: join(FIXTURES_DIR, "tasks.yaml"),
      });

      expect(result.content).toHaveLength(1);
      const data = JSON.parse(result.content[0].text);

      expect(data.format).toBe("yaml");
      expect(data.tasks).toHaveLength(3);
      expect(data.tasks[0].title).toBe("Configure environment");
    });

    it("parses JSON task file", async () => {
      const result = await listTasksTool.handler({
        filePath: join(FIXTURES_DIR, "tasks.json"),
      });

      expect(result.content).toHaveLength(1);
      const data = JSON.parse(result.content[0].text);

      expect(data.format).toBe("json");
      expect(data.tasks).toHaveLength(2);
      expect(data.tasks[0].title).toBe("Task from JSON");
    });

    it("returns error for non-existent file", async () => {
      const result = await listTasksTool.handler({
        filePath: "non-existent-file.md",
      });

      expect(result.isError).toBe(true);
      const data = JSON.parse(result.content[0].text);
      expect(data.error).toBeDefined();
      expect(data.tasks).toEqual([]);
    });

    it("has correct tool metadata", () => {
      expect(listTasksTool.name).toBe("list_tasks");
      expect(listTasksTool.description).toContain("Parse");
      expect(listTasksTool.description).toContain("task");
    });
  });

  describe("get_status tool", () => {
    beforeEach(async () => {
      await mkdir(TEMP_STATE_DIR, { recursive: true });
    });

    afterEach(async () => {
      await rm(TEMP_STATE_DIR, { recursive: true, force: true });
    });

    it("returns no_state when state file does not exist", async () => {
      const result = await getStatusTool.handler({
        stateDir: TEMP_STATE_DIR,
      });

      expect(result.content).toHaveLength(1);
      const data = JSON.parse(result.content[0].text);

      expect(data.status).toBe("no_state");
      expect(data.message).toContain("No execution state found");
    });

    it("returns state when state file exists", async () => {
      // Initialize and save state
      // initStateDir creates .oki-task subdirectory inside TEMP_STATE_DIR
      const stateDir = await initStateDir(TEMP_STATE_DIR);
      const testContent = "- [ ] Test task";
      const initialState = createInitialState(
        "test-tasks.md",
        "markdown",
        testContent,
        [{ id: "task-1", title: "Test task", status: "pending", order: 1 }]
      );
      await saveState(stateDir, initialState);

      // get_status expects the stateDir to be the .oki-task directory itself
      const result = await getStatusTool.handler({
        stateDir: stateDir,
      });

      expect(result.content).toHaveLength(1);
      const data = JSON.parse(result.content[0].text);

      // New get_status format
      expect(data.executionStatus).toBe("not_started");
      expect(data.progress.total).toBe(1);
      expect(data.progress.pending).toBe(1);
      expect(data.tasks).toHaveLength(1);
      expect(data.tasks[0].title).toBe("Test task");
    });

    it("has correct tool metadata", () => {
      expect(getStatusTool.name).toBe("get_status");
      expect(getStatusTool.description).toContain("status");
    });
  });
});
