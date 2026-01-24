export const CLAUDE_COMMAND_TEMPLATE = `---
description: Execute batch of development tasks automatically using oki-task MCP tools
---
$ARGUMENTS

You have access to the **oki-task** MCP server which provides tools for batch task execution.

## Available MCP Tools

Use these tools from the oki-task MCP server:

- **list_tasks** - Parse a task file and list all tasks with their IDs
- **get_status** - Get current execution state (active task, completed tasks, pending)
- **test** - Verify oki-task MCP server is working correctly

## Workflow

### If input is a file path (ends with .md, .yaml, .json, .yml):
1. Use \`list_tasks\` with the file path to parse and display tasks
2. Confirm the task list with the user
3. Execute each task sequentially, updating status as you go
4. Use \`get_status\` to track progress

### If input is "init":
1. Ask the user to paste their task list
2. Save to a temporary file or parse inline
3. Follow the file workflow above

### If input is "test":
1. Use the \`test\` tool to verify oki-task is working
2. Report the result to the user

### If input is "status":
1. Use \`get_status\` to check current execution state
2. Report active task, completed tasks, and pending tasks

## Execution Guidelines

For each task:
1. Announce: "Starting task [ID]: [description]"
2. Execute the task thoroughly with your coding capabilities
3. On completion: "Completed task [ID]"
4. Continue to next task

If a task is unclear, ask for clarification before proceeding.
If a task fails, report the error and ask whether to continue or stop.
`;
