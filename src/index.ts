#!/usr/bin/env node
import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import type { Message } from "./core/types.js";
import { runAgent } from "./core/agent.js";
import { providers } from "./config.js";
import { sysPrompt } from "./prompt.js";
import { loadTools } from "./tools/index.js";
import { chooseModel, createModel } from "./ui/selector.js";
import { banner, PROMPT } from "./ui/tui.js";

const sessionId = process.argv[2] ?? "default";
const historyFile = `./history-${sessionId}.json`;

async function loadHistory(): Promise<Message[]> {
  try {
    return JSON.parse(await readFile(historyFile, "utf8"));
  } catch {
    return [];
  }
}

async function main() {
  const messages = await loadHistory();
  if (messages[0]?.role !== "system") {
    messages.unshift({ role: "system", content: sysPrompt });
  }

  const tools = await loadTools();
  let active = createModel(providers.groq!.apiKey ? "groq" : "ollama");
  let rl = createInterface({ input: process.stdin, output: process.stdout });
  banner(sessionId);

  while (true) {
    const input = (await rl.question(PROMPT)).trim();
    if (!input) continue;
    if (input === "/exit") break;

    if (input === "/model") {
      rl.close();
      active = await chooseModel(active);
      rl = createInterface({ input: process.stdin, output: process.stdout });
      continue;
    }

    messages.push({ role: "user", content: input });
    await runAgent(active.adapter, active.model, tools, messages, async (command) => {
      const answer = await rl.question(`\nAllow command?\n  ${command}\n[y/N] `);
      return /^y(es)?$/i.test(answer.trim());
    });
    await writeFile(historyFile, JSON.stringify(messages, null, 2));
  }

  rl.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
