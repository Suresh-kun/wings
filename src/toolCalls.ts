import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { exec } from "node:child_process";

/**
 * Provider-neutral tool definition.
 */
export interface ToolDef {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters: Record<string, unknown>;
  };
}

export const toolList: ToolDef[] = [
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
      name: "write_file",
      description: "Write text to a file. Paths are relative to the current directory. Creates or overwrites.",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "File path, e.g. 'data/liquidations.csv'" },
          content: { type: "string", description: "Full file content" },
        },
        required: ["path", "content"],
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
      description: "Search the web using Searxng. Use for current events or facts you're unsure about.",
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
    },
  },
  {
    type: "function",
    function: {
      name: "run_shell",
      description: "Run a shell command and return its output. Use for terminal commands.",
      parameters: {
        type: "object",
        properties: {
          command: { type: "string", description: "The shell command to run, e.g. 'ls -la'" },
        },
        required: ["command"],
      },
    },
  },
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
      const url = new URL("http://localhost:8888/search");
      url.searchParams.set("format", "json");
      url.searchParams.set("q", query);
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`SearXNG returned ${res.status}`);

      const data = (await res.json()) as {
        results: { title: string; url: string; content?: string }[];
      };
      if (!data.results.length) return "No results found.";

      return JSON.stringify(
        data.results.slice(0, 15).map((r) => ({
          title: r.title,
          url: r.url,
          snippet: r.content ?? "",
        })),
      );
    } catch (err) {
      console.log(`┊ search failed: ${(err as Error).message}`);
      return `Error: ${(err as Error).message}`;
    }
  }

  if (name === "list_tools") {
    return toolList
      .map((t) => `- ${t.function.name}: ${t.function.description ?? ""}`)
      .join("\n");
  }

  if (name === "write_file") {
    try {
      const content = String(args.content ?? "");
      await writeFile(target, content, "utf8");
      return `Wrote ${content.length} bytes to ${target}`;
    } catch (err) {
      return `Error: ${(err as Error).message}`;
    }
  }

  if (name === "run_shell") {
    const command = String(args.command ?? "");
    if (!command) return "Error: missing command";

    return await new Promise((resolve) => {
      exec(
        command,
        { cwd: process.cwd(), timeout: 30_000, maxBuffer: 1024 * 1024 },
        (err, stdout, stderr) => {
          if (err) {
            resolve(`Error: ${err.message}\n${stderr}`.trim());
            return;
          }
          resolve(stdout + stderr || "(no output)");
        },
      );
    });
  }

  return `Error: unknown tool '${name}'`;
}