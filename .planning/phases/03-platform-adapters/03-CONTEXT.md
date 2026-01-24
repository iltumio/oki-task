# Phase 3: Platform Adapters - Context

**Gathered:** 2025-01-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Make oki-task work as a slash command (`/oki-task`) on both Claude Code and Crush/opencode. The same commands should work identically on both platforms, with the core business logic shared and only thin platform-specific adapters differing.

</domain>

<decisions>
## Implementation Decisions

### Output formatting
- Verbosity: Standard level — show task preview list, status indicators, and next steps
- Styling: Use terminal colors (chalk) for output formatting
- Progress display: Simple status line format ("Task 2 of 5: Adding user field...")
- Task results: Summary only ("✓ Task 1 complete" or "✗ Task 1 failed: reason")

### Platform parity
- Command identity: Functional parity — same behavior required, minor cosmetic differences acceptable
- Platform detection: Auto-detect platform, then confirm with user what was detected
- Installation verification: Built-in test command (`/oki-task test`) for quick self-check

### Claude's Discretion
- How to handle platform-specific limitations (graceful degradation vs fail with error)
- Exact implementation of platform detection logic
- What the test command actually verifies

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches for MCP integration and platform adapters.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-platform-adapters*
*Context gathered: 2025-01-24*
