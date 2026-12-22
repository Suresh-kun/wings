#!/usr/bin/env node

import type { Message } from "ollama";
import { createInterface } from "node:readline/promises";
import { banner, frame, PROMPT } from "./tui.js";

import { selectModel } from "./modelSelector.js";
import { chatReply, loadHistory, saveHistory } from "./model.js";
import { listModels, setModel, model } from "./modelSelector.js";

const sessionId = process.argv[2] ?? "default";
const historyFile = `./history-${sessionId}.json`;

async function main() {
  const messages: Message[] = await loadHistory(historyFile)?? [];

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  banner(sessionId);

  while (true) {
    const input = (await rl.question(PROMPT)).trim();
    if (!input) break;
    if (input === "/exit") break;


   if (input === "/model") {
    const picked = await selectModel(await listModels(), model);
    if (picked) setModel(picked);
    continue;
    }

    messages.push({ role: "user", content: input });

    await frame(() => chatReply(messages));

    await saveHistory(historyFile, messages);
  }

  rl.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});