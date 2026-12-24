#!/usr/bin/env node

import "dotenv/config";

import { toolList } from "./toolCalls.js";
import{shrink} from "./context/shrink.js";
import { createInterface } from "node:readline/promises";
import { banner, frame, PROMPT } from "./tui.js";
import { sysPrompt } from "./sysPrompt.js";
import {  pickProvider, pickModel,  } from "./modelSelector.js";
import { chatReply, loadHistory, saveHistory, type Message } from "./model.js";

const sessionId = process.argv[2] ?? "default";
const historyFile = `./history-${sessionId}.json`;

async function main() {
  const messages: Message[] = await loadHistory(historyFile);

  if (messages.length === 0 || messages[0]?.role !== "system") {
    messages.unshift({ role: "system", content: sysPrompt });
  }

  let rl = createInterface({ input: process.stdin, output: process.stdout });
  banner(sessionId);
  

  while (true) {
    const input = (await rl.question(PROMPT)).trim();
    if (!input) continue;
    if (input === "/exit") break;

  if (input === "/model") {
    rl.close();
  await pickProvider();
  await pickModel();
   rl = createInterface({ input: process.stdin, output: process.stdout });
  continue;
  }

    if(messages.length > 40) {
      shrink(messages);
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