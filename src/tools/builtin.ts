import { exec } from "node:child_process";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Tool } from "../core/types.js";

const resolve = (args: Record<string, unknown>) =>
  path.resolve(process.cwd(), String(args.path ?? "."));
const fail = (e: unknown) => `Error: ${(e as Error).message}`;

// All built-in tools take only string arguments.
function tool(
  name: string,
  description: string,
  props: Record<string, string>,
  required: string[],
  run: (args: Record<string, unknown>) => Promise<string>,
): Tool {
  const properties = Object.fromEntries(
    Object.entries(props).map(([key, desc]) => [key, { type: "string", description: desc }]),
  );
  return { name, description, parameters: { type: "object", properties, required }, run };
}

export const builtinTools: Tool[] = [
  tool("read_file", "Read a text file.", { path: "File path" }, ["path"], async (args) => {
    try {
      return await readFile(resolve(args), "utf8");
    } catch (e) {
      return fail(e);
    }
  }),

  tool("write_file", "Write text to a file.", { path: "File path", content: "File content" }, ["path", "content"], async (args) => {
    try {
      const file = resolve(args);
      const content = String(args.content ?? "");
      await writeFile(file, content, "utf8");
      return `Wrote ${content.length} bytes to ${file}`;
    } catch (e) {
      return fail(e);
    }
  }),

  tool("list_dir", "List files in a directory.", { path: "Directory path" }, [],
     async (args) => {
        try {
          return (await readdir(resolve(args))).join("\n") || "(empty)";
        } catch (e) {
          return fail(e);
        }
      }
  ),

  tool("web_search", "Search the web using SearXNG.", { query: "Search query" }, ["query"], async (args) => {
    const query = String(args.query ?? "");
    if (!query) return "Error: missing query";
    try {
      const url = new URL("http://localhost:8888/search");
      url.searchParams.set("format", "json");
      url.searchParams.set("q", query);
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error(`SearXNG returned ${res.status}`);
      const data = (await res.json()) as { results: { title: string; url: string; content?: string }[] };
      if (!data.results.length) return "No results found.";
      return JSON.stringify(
        data.results.slice(0, 15).map((r) => ({ title: r.title, url: r.url, snippet: r.content ?? "" })),
      );
    } catch (e) {
      return fail(e);
    }
  }),

  tool("run_shell", "Run a shell command.", { command: "Command to run" }, ["command"], (args) => {
    const command = String(args.command ?? "");
    if (!command) return Promise.resolve("Error: missing command");
    return new Promise((resolvePromise) => {
      exec(command, { cwd: process.cwd(), timeout: 30_000 }, (err, stdout, stderr) => {
        resolvePromise(err ? `Error: ${err.message}\n${stderr}`.trim() : stdout + stderr || "(no output)");
      });
    });
  }),
];
