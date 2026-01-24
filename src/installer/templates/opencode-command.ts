export const OPENCODE_COMMAND_TEMPLATE = `---
description: Execute batch of development tasks automatically using oki-task MCP tools
---
$ARGUMENTS

You have access to the **oki-task** MCP server which provides tools for batch task execution.

## Available MCP Tools

Use these tools from the oki-task MCP server:

- **list_tasks** - Parse a task file and list all tasks with their IDs
- **start_task** - Begin a task (marks it as in-progress)
- **complete_task** - Mark a task as completed
- **fail_task** - Mark a task as failed with error details
- **skip_task** - Skip a task with a reason
- **get_status** - Get current execution state with progress
- **test** - Verify oki-task MCP server is working correctly

## Workflow

### If input is a file path (ends with .md, .yaml, .json, .yml):
1. Use \`list_tasks\` with the file path to parse and load tasks
2. Show the user a preview of all tasks
3. Ask for confirmation before starting execution
4. Execute tasks using the execution flow below

### If input is "init":
1. Ask the user to paste their task list
2. Save it as a temporary file (e.g., \`.oki-task/tasks.md\`)
3. Use \`list_tasks\` to load and parse the file
4. Follow the execution flow below

### If input is "test":
1. Use the \`test\` tool to verify oki-task is working
2. Report the result to the user

### If input is "status":
1. Use \`get_status\` to check current execution state
2. Report progress, active task, and per-task status

### If input is "resume":
1. Use \`get_status\` to find the next pending task
2. Continue with the execution flow below

## Execution Flow

For each pending task:

1. **Start the task:**
   - Call \`start_task\` with the task ID
   - Announce: "Task N of M: [title]"

2. **Execute the task:**
   - Use your full coding capabilities to complete the task
   - Read files, write code, run tests as needed

3. **On success:**
   - Call \`complete_task\` with the task ID
   - Optionally include a summary of what was done

4. **On failure:**
   - Call \`fail_task\` with the task ID and error description
   - Set \`retriable: true\` if the error seems fixable
   - Ask the user if they want to retry or skip

5. **Continue:**
   - Move to the next pending task
   - Repeat until all tasks are processed

## Error Handling

- If a task is unclear, ask for clarification BEFORE calling start_task
- If a task fails, report the specific error
- Offer to retry (with different approach) or skip
- Use \`skip_task\` when user wants to skip a failed task

## Progress Reporting

- Always announce current progress: "Task N of M"
- At the end, use \`get_status\` to show final summary
- Report: completed, failed, and skipped task counts
`;
