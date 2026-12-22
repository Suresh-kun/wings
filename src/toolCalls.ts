import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import type { Tool } from "ollama";

export const toolList: Tool[] = [
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read a text file. Paths are relative to the current directory.",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "File path, e.g. 'tsconfig.json' or 'src/index.ts'" },
        },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_dir",
      description: "List files in a directory. Defaults to the current directory.",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Directory path. Defaults to '.'" },
        },
      },
    },
  },
  {
  type: "function",
  function: {
    name: "web_search",
    description: "Search the web using DuckDuckGo. Use for current events or facts you're unsure about.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query" },
      },
      required: ["query"],
    },
  },
  },
  {
  type: "function",
  function: {
    name: "list_tools",
    description: "List all available tools and their descriptions.",
    parameters: { type: "object", properties: {} },
  }
  }
];

export async function executeTool(
  name: string,
  args: Record<string, unknown>,
): Promise<string> {
  const target = path.resolve(process.cwd(), String(args.path ?? "."));

  if (name === "read_file") {
    try {
      return await readFile(target, "utf8");
    } catch (err) {
      return `Error: ${(err as Error).message}`;
    }
  }

  if (name === "list_dir") {
    try {
      const entries = await readdir(target);
      return entries.join("\n") || "(empty)";
    } catch (err) {
      return `Error: ${(err as Error).message}`;
    }
  }

 if (name === "web_search") {
  const query = String(args.query ?? "");
  if (!query) return "Error: missing query";

  try {
    const { Browser } = await import("ddg-rs");
    const results = new Browser().liteSearch(query, "wt-wt", 3);
    return JSON.stringify(results.map((r: any) => ({ title: r.title, url: r.url, snippet: r.snippet })));
  } catch (err) {
    return `Error: ${(err as Error).message}`;
  }
}

  return `Error: unknown tool '${name}'`;
}