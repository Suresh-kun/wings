// providers.ts: sends the chat to the AI. Same code for every provider.
import type OpenAI from "openai";
import type { ToolDef } from "./toolCalls.js";
import { client, model } from "./modelSelector.js";

export type Message = OpenAI.Chat.ChatCompletionMessageParam;
type Reply = OpenAI.Chat.ChatCompletionAssistantMessageParam & { content: string };

export async function chat(messages: any[], tools: any[]) {
  const stream = await client.chat.completions.create({ model, messages, tools, stream: true });
  let content = "";
  const calls: any[] = [];

  for await (const chunk of stream) {
    const part = chunk.choices[0]?.delta;
    if (part?.content) {
      process.stdout.write(part.content);
      content += part.content;
    }
    // tool requests also arrive in pieces, so glue them together
    for (const t of part?.tool_calls ?? []) {
      const call = (calls[t.index] ??= { id: t.id, type: "function", function: { name: "", arguments: "" } });
      call.function.name += t.function?.name ?? "";
      call.function.arguments += t.function?.arguments ?? "";
    }
  }

  if (content) console.log();
  return { role: "assistant", content, tool_calls: calls.length ? calls : undefined } as Reply;
}