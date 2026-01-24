# oki-task Sample Project

A sample React project for testing the **oki-task** plugin.

## Setup

```bash
cd sample-project
npm install
npm run dev   # Optional: verify it runs at http://localhost:5173
```

---

## Test Scenarios

### Test 1: Basic Task Execution

Run this command in Claude Code or opencode:

```
/oki-task tasks.md
```

**Expected behavior:**
- Lists 4 tasks and asks for confirmation
- Executes each task sequentially
- Shows progress "Task N of 4"
- Creates components and updates App.tsx
- Shows final summary

**Verify:** Run `npm run dev` and check the app has a welcome message and counter.

---

### Test 2: Check Status

After running tasks, check the status:

```
/oki-task status
```

**Expected:** Shows completed tasks with progress summary.

---

### Test 3: Rollback on Failure

First, reset the project:

```bash
git checkout .
git clean -fd
```

Then run:

```
/oki-task tasks-rollback-test.md
```

**Expected behavior:**
- Task 1 succeeds (creates Button component)
- Task 2 fails (imports fake package)
- Changes from Task 2 are rolled back
- Task 3 can continue or be skipped

---

### Test 4: Test MCP Connection

Verify oki-task is connected:

```
/oki-task test
```

**Expected:** Shows "oki-task is working correctly" with version.

---

### Test 5: Resume Interrupted Execution

1. Start tasks: `/oki-task tasks.md`
2. After 1-2 tasks complete, press Ctrl+C
3. Check status: `/oki-task status`
4. Resume: `/oki-task resume`

**Expected:** Resumes from where it stopped.

---

## Reset Project

To reset to initial state:

```bash
git checkout .
git clean -fd
rm -rf .oki-task
```

---

## Task Files

### tasks.md (4 simple tasks)
```markdown
- [ ] Add a welcome message component
- [ ] Create a counter component
- [ ] Add counter to App
- [ ] Update page title
```

### tasks-rollback-test.md (rollback test)
```markdown
- [ ] Create Button component
- [ ] Import from fake package (will fail)
- [ ] Create Card component
```
