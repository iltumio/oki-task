# Pitfalls Research

**Domain:** AI coding assistant task automation (multi-task orchestration plugin)
**Researched:** 2025-01-24
**Confidence:** HIGH (based on Anthropic official guidance, OpenCode documentation, and established multi-agent patterns)

## Critical Pitfalls

These mistakes cause rewrites or major architectural problems.

---

### Pitfall 1: Context Accumulation Death Spiral

**What goes wrong:** Running multiple tasks sequentially in a single context window causes quality degradation on later tasks. The LLM loses focus, forgets constraints, hallucinates file contents, and makes increasingly poor decisions.

**Why it happens:** LLM context windows have soft limits on effective attention. Even with 200K tokens, the model's ability to recall and apply information from early in the conversation degrades. Each task adds more context (file reads, edits, tool outputs), compounding the problem.

**How to avoid:**
- **Fresh context per task/group is mandatory** - This is why the PROJECT.md explicitly requires it
- Spawn new agent instances for each task rather than chaining in conversation
- If grouping related tasks, limit group size (3-5 max)
- Clear context between unrelated tasks, not just at conversation end

**Warning signs:**
- Later tasks have lower success rates than earlier ones
- Agent starts referencing files/changes from previous unrelated tasks
- Quality metrics show declining accuracy over task sequence
- Agent "forgets" project conventions established in early context

**Phase to address:** Phase 1 (Core Architecture) - Context management is foundational

**Source:** Anthropic's "Building Effective Agents" guidance explicitly states: "Use `/clear` frequently between tasks to reset the context window"

---

### Pitfall 2: Partial Rollback Corruption

**What goes wrong:** Rolling back a failed task corrupts work from successful related tasks in the same group. Or worse, rollback leaves the codebase in an inconsistent state with half-applied changes.

**Why it happens:** 
- Using git-level rollback (reset/revert) when changes span multiple files touched by multiple tasks
- No tracking of which files were modified by which specific task
- Atomic commit per group, not per task
- Not handling the case where Task B modified a file that Task A also touched

**How to avoid:**
- **Track file modifications per-task, not per-group** - Each task knows exactly which files it touched
- Take snapshots at task boundaries, not just group boundaries
- Use file-level rollback (restore individual files to pre-task state), not commit-level
- Test rollback scenarios during development: "Task 3 of 5 fails, roll back only Task 3"
- Consider git stash per-task or shadow copies rather than relying solely on git history

**Warning signs:**
- Rollback tests only cover "whole group fails" scenario
- No data structure tracking per-task file modifications
- Rollback implementation uses `git reset` instead of selective file restoration
- "It works" based only on happy path testing

**Phase to address:** Phase 2 (Execution Engine) - Rollback granularity is execution-specific

**Source:** PROJECT.md constraint: "Rollback only failed task" requires surgical precision

---

### Pitfall 3: Blocking Question Deadlock

**What goes wrong:** Agent gets stuck in an infinite clarification loop, or questions are asked at the wrong time (blocking unrelated tasks), or questions aren't persisted across context boundaries.

**Why it happens:**
- Questions asked mid-execution interrupt unrelated parallel work
- Fresh context per task means the agent doesn't remember previous clarifications
- No distinction between "blocking" questions (must answer before proceeding) and "advisory" questions (can proceed with defaults)
- Questions not queued/batched - asked one at a time causing user fatigue

**How to avoid:**
- **Persist Q&A state externally** - Questions and answers must survive context resets
- Categorize questions: blocking (stop all), task-blocking (stop this task), advisory (note for later)
- Batch related questions - ask "Here are 3 questions about Task 2" not 3 separate interrupts
- Set question limits - "After 2 clarifications, attempt with best guess and flag for review"
- Implement question inheritance: answers to common questions propagate to similar tasks

**Warning signs:**
- Q&A handled only in conversation memory
- No mechanism to pre-answer common questions
- Single-question-at-a-time user interaction
- No timeout/skip mechanism for questions

**Phase to address:** Phase 3 (User Interaction) - Question flow is a user-facing concern

---

### Pitfall 4: Task Grouping Over-Intelligence

**What goes wrong:** The analyzer agent creates overly complex groupings that seem smart but make execution and rollback harder. Groups become interdependent in ways that defeat the purpose of isolation.

**Why it happens:**
- Analyzer tries to optimize for efficiency over reliability
- Grouping based on file proximity without considering change independence
- No validation that grouped tasks can actually share context safely
- "Related" is conflated with "should share context"

**How to avoid:**
- **Default to no grouping** - Only group when explicitly beneficial
- Group criteria must be strict: same file AND same logical concern
- Never group tasks that might conflict (both want to modify same function)
- Allow user override: "Run these separately even if analyzer suggests grouping"
- Test groups for rollback independence before committing to grouping

**Warning signs:**
- Analyzer creates groups larger than 3 tasks
- Groups based solely on "same directory" or "same file type"
- No mechanism to reject analyzer's grouping suggestions
- Rollback tests don't cover "middle task in group fails"

**Phase to address:** Phase 2 (Execution Engine) - Grouping logic is execution architecture

---

### Pitfall 5: Platform Abstraction Leakage

**What goes wrong:** Abstractions for cross-platform support (opencode + Claude Code) leak platform-specific behaviors, causing subtle bugs on one platform while working on the other.

**Why it happens:**
- Developing primarily on one platform, testing on other as afterthought
- Platform differences in: tool naming, permission models, context management, session handling
- Assuming feature parity where platforms actually differ
- Thin adapter layer that doesn't account for semantic differences

**How to avoid:**
- **Test on both platforms from day 1** - Not "port later"
- Document platform differences explicitly (create a PLATFORM_DIFFERENCES.md)
- Use feature detection, not platform detection
- Build mock/stub layers for platform-specific features during testing
- CI runs on both platforms, not just one

**Warning signs:**
- README says "works on X, should work on Y"
- No automated tests on secondary platform
- Adapter layer under 100 lines of code (too thin for real differences)
- Platform differences discovered in production, not development

**Phase to address:** Phase 1 (Core Architecture) - Platform abstraction is foundational

**Source:** Both platforms share "similar architecture" but similarity != identical

---

### Pitfall 6: State Loss on Crash

**What goes wrong:** Plugin crashes mid-batch, user restarts, and all progress is lost. Tasks that succeeded need to be re-run, or worse, partially-applied changes are abandoned without cleanup.

**Why it happens:**
- State held only in memory
- Crash recovery not considered in design
- No distinction between "task completed" (state updated) and "task committed" (state persisted)
- Optimistic state updates without journaling

**How to avoid:**
- **Persist state to disk after every task completion** - Not just at end
- Use append-only log (journal) for crash recovery
- Store: task status, files modified, questions asked/answered, rollback points
- On startup, detect incomplete batch and offer: resume, rollback, or abandon
- Test crash recovery: kill process mid-batch, verify recovery works

**Warning signs:**
- State management uses in-memory objects only
- No file writes until batch completes
- No startup recovery logic
- "We'll add persistence later"

**Phase to address:** Phase 2 (Execution Engine) - State persistence is core to reliability

---

## Moderate Pitfalls

These mistakes cause delays, technical debt, or degraded user experience.

---

### Pitfall 7: Ambiguous Task Parsing

**What goes wrong:** Parser accepts malformed task lists, leading to tasks that can't be executed or are misinterpreted. User pastes ClickUp export, parser mangles it silently.

**Why it happens:**
- Parser too permissive (accepts anything, hopes for the best)
- No validation between parsing and execution
- Markdown/plain text ambiguity not handled
- Task boundaries unclear when tasks span multiple lines

**How to avoid:**
- **Strict parser with clear error messages** - "Line 3 ambiguous: did you mean X or Y?"
- Preview parsed tasks before confirmation
- Support multiple input formats explicitly (Markdown checklist, numbered list, etc.)
- Require task confirmation step after parsing, before execution

**Warning signs:**
- Parser uses single regex for all formats
- No task preview/confirmation step
- Silent task dropping or merging
- "Works with my task list format"

**Phase to address:** Phase 1 (Core Architecture) - Parsing is input handling

---

### Pitfall 8: Summary Report Information Overload

**What goes wrong:** Final summary is either too verbose (wall of text) or too terse (missing crucial information). User can't quickly understand what happened and what needs attention.

**Why it happens:**
- Summary generated without understanding what user actually needs
- Equal weight given to successful vs. failed tasks
- No progressive disclosure (summary → details on demand)
- Raw output dumped instead of synthesized summary

**How to avoid:**
- **Structured summary**: Succeeded (count), Failed (count), Questions answered (count)
- Failed tasks get detail, succeeded tasks get one-liners
- Link to detailed logs rather than embedding them
- Test summary readability with real batch outputs

**Warning signs:**
- Summary longer than original task list
- Success and failure look the same in summary
- No way to drill into specific task details
- Summary is just concatenated agent outputs

**Phase to address:** Phase 3 (User Interaction) - Reporting is user-facing

---

### Pitfall 9: Retry Storm

**What goes wrong:** Failed task retries repeatedly with same context, wasting API credits and time on guaranteed-to-fail attempts.

**Why it happens:**
- Retry logic doesn't distinguish between retriable and non-retriable failures
- Same prompt/context used for retry (definition of insanity)
- No backoff, retries happen instantly
- Retry count not bounded

**How to avoid:**
- **Classify failures**: retriable (network error, rate limit) vs. non-retriable (task is impossible)
- Modify context on retry: add error message, ask for different approach
- Exponential backoff with jitter
- Maximum retry count (3 is reasonable)
- After max retries, mark as failed and move on

**Warning signs:**
- Same retry logic for all failure types
- Retry uses identical prompt
- No retry count limit
- Retries happen immediately

**Phase to address:** Phase 2 (Execution Engine) - Retry logic is execution concern

---

### Pitfall 10: Permission Model Mismatch

**What goes wrong:** Plugin requests permissions that user has already granted at platform level, causing duplicate prompts. Or plugin assumes permissions that aren't granted, causing silent failures.

**Why it happens:**
- Plugin has own permission model that conflicts with platform's
- Not checking platform permission state before requesting
- Different permission granularity between platforms

**How to avoid:**
- **Inherit platform permission model** - Don't reinvent
- Check existing permissions before requesting
- Document which permissions plugin needs and why
- Handle "permission denied" gracefully, not as crash

**Warning signs:**
- Plugin has its own allowlist separate from platform's
- Duplicate permission prompts for same action
- "Permission denied" causes unhandled exception
- No documentation of required permissions

**Phase to address:** Phase 1 (Core Architecture) - Permission handling is platform integration

---

## Technical Debt Patterns

Shortcuts that accumulate interest over time.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| In-memory only state | Faster development | Crash loses all progress, no debugging | Never in v1 - state persistence is table stakes |
| Single platform development | Ship faster | Platform port becomes rewrite | Only if explicitly planning single-platform MVP |
| Regex-only task parsing | Works for known formats | Breaks silently on new formats | Early prototyping only |
| Synchronous execution | Simpler code | Can't show progress, UI feels frozen | CLI mode only, not TUI |
| Git commit per group | Simpler rollback | Can't rollback single task | Only if group size always = 1 |
| Hardcoded retry count | No configuration needed | Users can't tune for their use case | Acceptable with reasonable default (3) |
| Console logging | Easy debugging | No structured logs, hard to aggregate | Development only |

---

## "Looks Done But Isn't" Checklist

Features that are commonly implemented superficially.

- [ ] **Task parsing:** Often missing - multiline tasks, nested lists, mixed formats
- [ ] **Rollback:** Often missing - partial file changes, cross-file dependencies, binary files
- [ ] **Question flow:** Often missing - question timeout, answer persistence, question batching
- [ ] **Platform support:** Often missing - actual testing on secondary platform
- [ ] **State persistence:** Often missing - crash recovery, resume capability
- [ ] **Progress reporting:** Often missing - real-time updates, ETA estimation
- [ ] **Error messages:** Often missing - actionable guidance, not just stack traces
- [ ] **Retry logic:** Often missing - failure classification, context modification

---

## Recovery Strategies

When pitfalls are already embedded.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Context accumulation issues | LOW | Add context clearing between tasks - mostly additive change |
| Partial rollback corruption | HIGH | Requires redesign of state tracking - need per-task file tracking |
| Blocking question deadlock | MEDIUM | Add external Q&A state store - moderate refactor |
| Over-intelligent grouping | LOW | Add user override and conservative defaults - configuration change |
| Platform abstraction leakage | HIGH | May require rewrite of adapter layer - depends on severity |
| State loss on crash | MEDIUM | Add journaling layer - can be additive if state model is clean |
| Ambiguous task parsing | MEDIUM | Add validation layer between parse and execute - refactor |
| Summary information overload | LOW | Restructure output format - purely presentational |
| Retry storm | LOW | Add failure classification and backoff - localized change |
| Permission model mismatch | MEDIUM | Depends on how deeply custom permissions are embedded |

---

## Phase-Specific Warnings

Summary of which phases face which pitfalls.

| Phase | Primary Pitfalls | Mitigation Focus |
|-------|------------------|------------------|
| Phase 1: Core Architecture | Platform abstraction, Task parsing, Permission model | Design for both platforms from start, strict parser with preview |
| Phase 2: Execution Engine | Context accumulation, Partial rollback, State loss, Retry storm, Grouping | Per-task state tracking, journaling, failure classification |
| Phase 3: User Interaction | Blocking questions, Summary overload | External Q&A state, structured progressive-disclosure reporting |

---

## Sources

- Anthropic "Building Effective Agents" (Dec 2024): https://www.anthropic.com/research/building-effective-agents
  - Key insight: "Use `/clear` frequently between tasks", "agents' autonomy means higher costs and potential for compounding errors"
  
- Anthropic "Claude Code: Best Practices" (Apr 2025): https://www.anthropic.com/engineering/claude-code-best-practices
  - Key insight: Fresh context importance, recovery patterns, multi-Claude workflows
  
- OpenCode Documentation (Jan 2026): https://opencode.ai/docs
  - Key insight: Plugin architecture, agent types, SDK patterns, event hooks
  
- OpenCode Agents Documentation: https://opencode.ai/docs/agents/
  - Key insight: Primary vs. subagent patterns, permission models, task permissions

- Claude Code Repository: https://github.com/anthropics/claude-code
  - Key insight: Platform capabilities, plugin architecture

**Confidence notes:**
- HIGH confidence on context management pitfalls (directly from Anthropic guidance)
- HIGH confidence on platform abstraction (explicit in PROJECT.md constraints)
- MEDIUM confidence on rollback specifics (derived from project requirements, not observed failures)
- HIGH confidence on state persistence patterns (standard distributed systems wisdom)
