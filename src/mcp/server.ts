#!/usr/bin/env node

/**
 * oki-task MCP Server (stub)
 * 
 * This is a placeholder MCP server. Actual functionality will be added
 * in later phases when task execution is implemented.
 * 
 * For now, it just starts and does nothing - enough to not crash
 * when the platform tries to load it.
 */

console.error("oki-task MCP server v0.1.0 (stub)");
console.error("No tools registered yet - coming in Phase 2+");

// Keep the process alive for a moment to avoid immediate exit
// In a real MCP server, this would be the stdio transport loop
setTimeout(() => {
  console.error("MCP server stub exiting");
}, 100);
