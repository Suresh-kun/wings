import { mcpTools } from "./mcp.js";
import { builtinTools } from "./builtin.js";
import type { Tool } from "../core/types.js";

// Built-in tools + GitHub MCP tools (when GITHUB_TOKEN is set).
export async function loadTools(): Promise<Tool[]> {
  const tools = [...builtinTools];
  const token = process.env.GITHUB_TOKEN;

  if (token) {
    try {
      const githubTools = await mcpTools("github", "https://api.githubcopilot.com/mcp/", token);
      tools.push(...githubTools);
    } catch (error) {
      console.error(`GitHub MCP unavailable: ${(error as Error).message}`);
    }
  }
  return tools;
}
