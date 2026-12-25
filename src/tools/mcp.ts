// MCP client: connects to an MCP server and wraps its tools as our Tool type.
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import type { Tool } from "../core/types.js";

export async function mcpTools(name: string, url: string, token?: string): Promise<Tool[]> {
  const client = new Client({ name: "wings", version: "1.0.0" });
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  await client.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers } }));
  const { tools } = await client.listTools();

  return tools.map((tool) => ({
    name: `${name}_${tool.name}`,
    description: tool.description ?? "",
    parameters: tool.inputSchema as Record<string, unknown>,
    async run(args) {
      const result = await client.callTool({ name: tool.name, arguments: args });
      return JSON.stringify(result.content);
    },
  }));
}
