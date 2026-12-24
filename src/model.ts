// chat.ts: saves the history and runs the tools.
import { readFile, writeFile } from "node:fs/promises";
import { toolList, executeTool } from "./toolCalls.js";
import { chat, type Message } from "./providers.js";

export type { Message };

export async function loadHistory(file: string): Promise<Message[]> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return [];
  }
}

export async function saveHistory(file: string, messages: Message[]) {
  await writeFile(file, JSON.stringify(messages, null, 2));
}

export async function chatReply(messages: Message[]) {
  for (let step = 0; step < 100; step++) {
    const reply = await chat(messages, toolList);
    messages.push(reply);
    if (!reply.tool_calls) return reply; // no tools wanted, so we are done

    for (const call of reply.tool_calls) {
      if (call.type !== "function") continue;
      const args = JSON.parse(call.function.arguments);
      const result = await executeTool(call.function.name, args);
      const content = typeof result === "string" ? result : JSON.stringify(result);
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }
  }
  throw new Error("Too many tool calls");
}