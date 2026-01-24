# Phase 2 Research: Core Infrastructure

**Phase:** 2 - Core Infrastructure
**Researched:** Sat Jan 24 2026
**Domain:** Task Parsing, State Management, CLI Input
**Confidence:** HIGH

## Summary

Phase 2 establishes the core task parsing and state management infrastructure for oki-task. The primary challenge is supporting multiple input formats (markdown task lists, YAML, JSON) while maintaining a consistent internal representation and providing crash-resilient state persistence.

The research confirms that **gray-matter** (4.3k stars, used by Gatsby, Astro, Netlify) is the standard library for parsing markdown with frontmatter, while the **yaml** library (1.6k stars, v2.8.2) provides robust YAML 1.1/1.2 parsing. Native JSON.parse handles JSON. The key insight is that gray-matter already handles YAML frontmatter extraction, and can be configured with custom engines for JSON frontmatter.

**Primary recommendation:** Use gray-matter for all markdown parsing (it extracts frontmatter and content automatically), yaml library for standalone YAML files, and JSON.parse for JSON files. Auto-detect format by file extension and content inspection.

## Task Format Research

### Markdown Format

**Confidence:** HIGH - gray-matter is the de facto standard

Gray-matter parses markdown files with YAML/JSON frontmatter, returning:
- `data`: Parsed frontmatter as JavaScript object
- `content`: Markdown body content (task list)
- `excerpt`: Optional excerpt extraction
- `orig`: Original input for debugging

**Supported markdown task syntax:**
```markdown
---
title: My Tasks
priority: high
---
- [ ] First task to complete
- [ ] Second task with more details
- [x] Already completed task
```

**Task extraction from markdown body:**
Parse the `content` for:
1. GitHub-style checkboxes: `- [ ]` (unchecked) / `- [x]` (checked)
2. Simple list items: `- ` or `* ` prefix
3. Numbered lists: `1. `, `2. `, etc.

**Parsing code pattern:**
```typescript
import matter from 'gray-matter';

const file = matter(content);
// file.data = { title: 'My Tasks', priority: 'high' }
// file.content = '- [ ] First task...'
```

### YAML Format

**Confidence:** HIGH - yaml library is comprehensive

For standalone YAML task files (`.yaml`/`.yml`):
```yaml
tasks:
  - id: task-1
    title: First task
    status: pending
  - id: task-2
    title: Second task
    status: pending
    depends_on: [task-1]
```

**Parsing code pattern:**
```typescript
import { parse } from 'yaml';

const data = parse(content);
// Handles YAML 1.1 and 1.2
// Returns native JS types (arrays, objects, strings, numbers, booleans)
```

**Key features:**
- Supports comments (can be preserved/modified)
- Never throws on invalid input (returns partial parse)
- Handles complex nested structures
- Type coercion for booleans, numbers, null

### JSON Format

**Confidence:** HIGH - Native Node.js

For JSON task files (`.json`):
```json
{
  "tasks": [
    { "id": "task-1", "title": "First task", "status": "pending" },
    { "id": "task-2", "title": "Second task", "status": "pending" }
  ]
}
```

**Parsing code pattern:**
```typescript
const data = JSON.parse(content);
// Native, fast, well-understood
```

### Format Detection

**Algorithm for auto-detection:**
1. **By file extension (primary):**
   - `.md`, `.markdown` -> Markdown with optional frontmatter
   - `.yaml`, `.yml` -> YAML
   - `.json` -> JSON
   
2. **By content inspection (fallback for stdin/pasted):**
   - Starts with `---\n` -> Markdown with YAML frontmatter
   - Starts with `{` or `[` -> JSON
   - Otherwise -> YAML or plain markdown list

```typescript
function detectFormat(content: string, filename?: string): 'markdown' | 'yaml' | 'json' {
  // Extension check first
  if (filename) {
    const ext = path.extname(filename).toLowerCase();
    if (['.md', '.markdown'].includes(ext)) return 'markdown';
    if (['.yaml', '.yml'].includes(ext)) return 'yaml';
    if (ext === '.json') return 'json';
  }
  
  // Content inspection
  const trimmed = content.trim();
  if (trimmed.startsWith('---\n')) return 'markdown';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  if (trimmed.startsWith('- ') || trimmed.match(/^\w+:/m)) return 'yaml';
  
  // Default to markdown (most permissive)
  return 'markdown';
}
```

## State Management Research

### State File Structure

**Confidence:** HIGH - Standard patterns for CLI state

The state file should be a single JSON document containing:

```typescript
interface TaskState {
  version: 1;                    // Schema version for migrations
  source: {
    file: string;                // Original input file path
    format: 'markdown' | 'yaml' | 'json';
    hash: string;                // Content hash for change detection
    parsedAt: string;            // ISO timestamp
  };
  tasks: Task[];
  execution: {
    startedAt?: string;          // ISO timestamp
    completedAt?: string;        // ISO timestamp
    currentTaskIndex?: number;   // For resume
  };
}

interface Task {
  id: string;                    // Generated or from source
  title: string;
  description?: string;
  status: 'pending' | 'in-progress' | 'completed' | 'failed' | 'skipped';
  order: number;                 // Execution order
  startedAt?: string;
  completedAt?: string;
  error?: string;                // Error message if failed
  metadata?: Record<string, unknown>;  // Pass-through from source
}
```

**Design rationale:**
- `version` enables schema migrations
- `source.hash` detects if original file changed
- Task `id` is generated if not provided (e.g., `task-1`, `task-2`)
- Timestamps are ISO 8601 for universal compatibility
- `execution.currentTaskIndex` enables resume after crash

### Storage Location

**Confidence:** HIGH - Convention matches project structure

**Primary location:** Project-local state file
```
.oki-task/
  state.json          # Current execution state
  history/            # Optional: completed runs
    2026-01-24T10-30-00.json
```

**Alternative for global tasks:**
```
~/.oki-task/
  state.json
```

**Location selection logic:**
1. If started with a file path, store state adjacent to that file (`.oki-task/`)
2. If started interactively, use current working directory
3. Never pollute user's home directory unless explicitly global

**State directory initialization:**
```typescript
async function getStateDir(sourceFile?: string): Promise<string> {
  const baseDir = sourceFile 
    ? path.dirname(path.resolve(sourceFile))
    : process.cwd();
  
  const stateDir = path.join(baseDir, '.oki-task');
  await fs.mkdir(stateDir, { recursive: true });
  return stateDir;
}
```

### Crash Recovery

**Confidence:** HIGH - Standard patterns

**Strategy: Write-ahead logging with atomic operations**

1. **Atomic state updates:** Write to temp file, then rename (atomic on POSIX)
```typescript
async function saveState(stateDir: string, state: TaskState): Promise<void> {
  const statePath = path.join(stateDir, 'state.json');
  const tempPath = path.join(stateDir, `state.${Date.now()}.tmp`);
  
  await fs.writeFile(tempPath, JSON.stringify(state, null, 2));
  await fs.rename(tempPath, statePath);  // Atomic on POSIX
}
```

2. **State recovery on startup:**
```typescript
async function loadOrRecoverState(stateDir: string): Promise<TaskState | null> {
  const statePath = path.join(stateDir, 'state.json');
  
  try {
    const content = await fs.readFile(statePath, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;  // Corrupted state - let user decide
  }
}
```

3. **Resume logic:**
- On startup, check for existing `state.json`
- If found with incomplete execution, prompt user: "Resume from task N?"
- If source file changed (hash mismatch), warn and offer to re-parse

## Parsing Strategy

### Task Extraction

**Confidence:** HIGH

**Unified task extraction algorithm:**

```typescript
interface ParseResult {
  tasks: Task[];
  metadata: Record<string, unknown>;
  warnings: string[];
}

function parseTaskFile(content: string, format: 'markdown' | 'yaml' | 'json'): ParseResult {
  switch (format) {
    case 'markdown':
      return parseMarkdownTasks(content);
    case 'yaml':
      return parseYamlTasks(content);
    case 'json':
      return parseJsonTasks(content);
  }
}
```

**Markdown task extraction:**
```typescript
import matter from 'gray-matter';

function parseMarkdownTasks(content: string): ParseResult {
  const file = matter(content);
  const warnings: string[] = [];
  
  // Extract tasks from content
  const lines = file.content.split('\n');
  const tasks: Task[] = [];
  let order = 0;
  
  for (const line of lines) {
    // GitHub-style checkbox
    const checkboxMatch = line.match(/^[-*]\s*\[([ x])\]\s*(.+)$/i);
    if (checkboxMatch) {
      const isCompleted = checkboxMatch[1].toLowerCase() === 'x';
      tasks.push({
        id: `task-${++order}`,
        title: checkboxMatch[2].trim(),
        status: isCompleted ? 'completed' : 'pending',
        order,
      });
      continue;
    }
    
    // Plain list item
    const listMatch = line.match(/^[-*]\s+(.+)$/);
    if (listMatch) {
      tasks.push({
        id: `task-${++order}`,
        title: listMatch[1].trim(),
        status: 'pending',
        order,
      });
    }
    
    // Numbered list
    const numberedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (numberedMatch) {
      tasks.push({
        id: `task-${++order}`,
        title: numberedMatch[1].trim(),
        status: 'pending',
        order,
      });
    }
  }
  
  if (tasks.length === 0) {
    warnings.push('No tasks found in markdown content');
  }
  
  return { tasks, metadata: file.data, warnings };
}
```

**YAML/JSON task extraction:**
```typescript
function parseStructuredTasks(data: unknown): ParseResult {
  const warnings: string[] = [];
  
  // Handle array at root
  if (Array.isArray(data)) {
    return { tasks: normalizeTaskArray(data), metadata: {}, warnings };
  }
  
  // Handle object with tasks key
  if (typeof data === 'object' && data !== null) {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.tasks)) {
      const { tasks, ...metadata } = obj;
      return { tasks: normalizeTaskArray(tasks), metadata, warnings };
    }
  }
  
  warnings.push('Expected array or object with "tasks" key');
  return { tasks: [], metadata: {}, warnings };
}

function normalizeTaskArray(arr: unknown[]): Task[] {
  return arr.map((item, index) => {
    if (typeof item === 'string') {
      return { id: `task-${index + 1}`, title: item, status: 'pending', order: index + 1 };
    }
    if (typeof item === 'object' && item !== null) {
      const obj = item as Record<string, unknown>;
      return {
        id: String(obj.id ?? `task-${index + 1}`),
        title: String(obj.title ?? obj.name ?? ''),
        description: obj.description as string | undefined,
        status: (obj.status as Task['status']) ?? 'pending',
        order: index + 1,
        metadata: obj,
      };
    }
    return { id: `task-${index + 1}`, title: String(item), status: 'pending', order: index + 1 };
  });
}
```

### Validation

**Confidence:** HIGH

**Pre-execution validation checklist:**
1. At least one task exists
2. All tasks have non-empty titles
3. No duplicate task IDs
4. Status values are valid enum members
5. Dependencies (if any) reference existing task IDs

```typescript
interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

function validateTasks(tasks: Task[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const ids = new Set<string>();
  
  if (tasks.length === 0) {
    errors.push('No tasks found');
    return { valid: false, errors, warnings };
  }
  
  for (const task of tasks) {
    if (!task.title?.trim()) {
      errors.push(`Task ${task.id}: title is required`);
    }
    
    if (ids.has(task.id)) {
      errors.push(`Duplicate task ID: ${task.id}`);
    }
    ids.add(task.id);
    
    const validStatuses = ['pending', 'in-progress', 'completed', 'failed', 'skipped'];
    if (!validStatuses.includes(task.status)) {
      errors.push(`Task ${task.id}: invalid status "${task.status}"`);
    }
  }
  
  return { valid: errors.length === 0, errors, warnings };
}
```

### Preview Display

**Confidence:** HIGH

**Console preview format:**
```
Found 5 tasks:

  1. [pending] Configure development environment
  2. [pending] Install dependencies  
  3. [pending] Create database schema
  4. [pending] Implement user authentication
  5. [pending] Write unit tests

Source: tasks.md (markdown)
Press Enter to begin execution, or Ctrl+C to cancel.
```

**Implementation:**
```typescript
import chalk from 'chalk';

function displayPreview(result: ParseResult, source: string): void {
  console.log(chalk.bold(`\nFound ${result.tasks.length} tasks:\n`));
  
  for (const task of result.tasks) {
    const statusColor = task.status === 'completed' ? chalk.green
      : task.status === 'failed' ? chalk.red
      : chalk.yellow;
    
    const checkbox = task.status === 'completed' ? '[x]'
      : task.status === 'failed' ? '[!]'
      : '[ ]';
    
    console.log(`  ${task.order}. ${statusColor(checkbox)} ${task.title}`);
  }
  
  console.log(chalk.dim(`\nSource: ${source}`));
}
```

## Recommendations

### Implementation Approach

**Recommended order:**
1. **Task types and interfaces** (`src/tasks/types.ts`) - Define Task, TaskState, ParseResult
2. **Format detection** (`src/tasks/detect.ts`) - Auto-detect input format
3. **Parsers** (`src/tasks/parsers/`) - markdown.ts, yaml.ts, json.ts
4. **State manager** (`src/tasks/state.ts`) - Load, save, recover state
5. **Preview display** (`src/tasks/preview.ts`) - Console output formatting
6. **CLI commands** - Integrate with commander: `oki-task <file>` and `oki-task init`
7. **Validation** (`src/tasks/validate.ts`) - Pre-execution checks

### Standard Stack

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| gray-matter | ^4.0.3 | Markdown frontmatter parsing | 4.3k stars, used by Gatsby/Astro/Netlify |
| yaml | ^2.8.2 | YAML parsing/stringifying | Comprehensive YAML 1.1/1.2 support, TypeScript |

**Installation:**
```bash
npm install gray-matter yaml
```

### Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| YAML parsing | Custom regex | `yaml` library | Edge cases (multiline, anchors, types) |
| Frontmatter extraction | Split on `---` | `gray-matter` | Handles edge cases, multiple formats |
| Content hashing | Manual implementation | `crypto.createHash('sha256')` | Built into Node.js |
| Atomic file writes | Direct fs.writeFile | Write to temp + rename | Data integrity on crash |

### Testing Strategy

**Unit tests (Vitest):**
1. Parser tests with fixture files for each format
2. Format detection edge cases
3. Validation logic
4. State serialization/deserialization

**Integration tests:**
1. Full parse -> preview -> state workflow
2. Crash recovery simulation
3. Resume from partial state

**Test fixtures:**
```
tests/fixtures/
  tasks.md           # Markdown with frontmatter
  tasks-simple.md    # Plain markdown list
  tasks.yaml
  tasks.json
  malformed/         # Invalid inputs for error handling
```

## Common Pitfalls

### Pitfall 1: Markdown Parsing Ambiguity
**What goes wrong:** Trying to parse free-form text as tasks
**Why it happens:** No clear boundary between task list and prose
**How to avoid:** 
- Require tasks to be in list format (`-`, `*`, or numbered)
- Use frontmatter to explicitly mark task sections
- Warn if no recognizable task patterns found
**Warning signs:** Zero tasks extracted from non-empty file

### Pitfall 2: State File Corruption
**What goes wrong:** Process killed during write, corrupted JSON
**Why it happens:** Non-atomic writes, crashes mid-operation
**How to avoid:**
- Always write to temp file first, then atomic rename
- Validate JSON structure on load
- Keep backup of previous state
**Warning signs:** JSON.parse throws, missing required fields

### Pitfall 3: Source File Changes During Execution
**What goes wrong:** User edits task file while execution in progress
**Why it happens:** External editor, version control sync
**How to avoid:**
- Store content hash in state
- Check hash before each task
- Prompt user on mismatch: "Source changed. Re-parse or continue?"
**Warning signs:** Task titles don't match state

### Pitfall 4: Encoding Issues
**What goes wrong:** UTF-8 BOM, different line endings
**Why it happens:** Files created on different platforms
**How to avoid:**
- Strip BOM if present
- Normalize line endings (replace `\r\n` with `\n`)
- Explicitly use `utf-8` encoding in fs calls
**Warning signs:** Parsing errors on first line, invisible characters

## Code Examples

### Complete Parser Module
```typescript
// src/tasks/parser.ts
import matter from 'gray-matter';
import { parse as parseYaml } from 'yaml';
import { Task, ParseResult } from './types.js';

export function parseTaskFile(
  content: string, 
  format: 'markdown' | 'yaml' | 'json'
): ParseResult {
  // Normalize line endings
  const normalized = content.replace(/\r\n/g, '\n');
  
  switch (format) {
    case 'markdown':
      return parseMarkdown(normalized);
    case 'yaml':
      return parseYaml(normalized);
    case 'json':
      return parseJson(normalized);
  }
}

function parseMarkdown(content: string): ParseResult {
  const file = matter(content);
  const tasks = extractTasksFromMarkdown(file.content);
  return { 
    tasks, 
    metadata: file.data as Record<string, unknown>,
    warnings: tasks.length === 0 ? ['No tasks found'] : []
  };
}

function extractTasksFromMarkdown(content: string): Task[] {
  const tasks: Task[] = [];
  const lines = content.split('\n');
  let order = 0;
  
  for (const line of lines) {
    const task = parseTaskLine(line, ++order);
    if (task) tasks.push(task);
  }
  
  return tasks;
}

function parseTaskLine(line: string, order: number): Task | null {
  // GitHub checkbox: - [ ] or - [x]
  const checkboxMatch = line.match(/^\s*[-*]\s*\[([ xX])\]\s*(.+)$/);
  if (checkboxMatch) {
    return {
      id: `task-${order}`,
      title: checkboxMatch[2].trim(),
      status: checkboxMatch[1].toLowerCase() === 'x' ? 'completed' : 'pending',
      order,
    };
  }
  
  // Plain list item: - or *
  const listMatch = line.match(/^\s*[-*]\s+(.+)$/);
  if (listMatch) {
    return {
      id: `task-${order}`,
      title: listMatch[1].trim(),
      status: 'pending',
      order,
    };
  }
  
  // Numbered list: 1. or 1)
  const numberedMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
  if (numberedMatch) {
    return {
      id: `task-${order}`,
      title: numberedMatch[1].trim(),
      status: 'pending',
      order,
    };
  }
  
  return null;
}
```

### State Manager Module
```typescript
// src/tasks/state.ts
import { createHash } from 'crypto';
import { readFile, writeFile, rename, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { TaskState, Task } from './types.js';

const STATE_DIR = '.oki-task';
const STATE_FILE = 'state.json';

export async function initStateDir(baseDir: string): Promise<string> {
  const stateDir = join(baseDir, STATE_DIR);
  await mkdir(stateDir, { recursive: true });
  return stateDir;
}

export async function saveState(stateDir: string, state: TaskState): Promise<void> {
  const statePath = join(stateDir, STATE_FILE);
  const tempPath = join(stateDir, `state.${Date.now()}.tmp`);
  
  const content = JSON.stringify(state, null, 2);
  await writeFile(tempPath, content, 'utf-8');
  await rename(tempPath, statePath);  // Atomic on POSIX
}

export async function loadState(stateDir: string): Promise<TaskState | null> {
  const statePath = join(stateDir, STATE_FILE);
  try {
    const content = await readFile(statePath, 'utf-8');
    return JSON.parse(content) as TaskState;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
}

export function computeHash(content: string): string {
  return createHash('sha256').update(content).digest('hex').slice(0, 16);
}

export function createInitialState(
  sourceFile: string,
  format: string,
  content: string,
  tasks: Task[]
): TaskState {
  return {
    version: 1,
    source: {
      file: sourceFile,
      format: format as 'markdown' | 'yaml' | 'json',
      hash: computeHash(content),
      parsedAt: new Date().toISOString(),
    },
    tasks,
    execution: {},
  };
}
```

## Sources

### Primary (HIGH confidence)
- [gray-matter GitHub](https://github.com/jonschlinkert/gray-matter) - README, API documentation
- [yaml library documentation](https://eemeli.org/yaml/) - Full API reference
- Node.js fs/promises documentation - Atomic file operations

### Secondary (MEDIUM confidence)
- Existing oki-task codebase - Patterns from Phase 1 implementation
- Common CLI state management patterns

## Metadata

**Confidence breakdown:**
- Task parsing: HIGH - Based on well-documented, battle-tested libraries
- State management: HIGH - Standard patterns, simple requirements
- Format detection: HIGH - Deterministic algorithm
- Crash recovery: HIGH - POSIX atomic rename is well-understood

**Research date:** Sat Jan 24 2026
**Valid until:** ~6 months (libraries are stable, patterns are established)
