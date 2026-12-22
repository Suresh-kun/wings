import { Ollama, type Message, type ToolCall } from "ollama";
import { toolList, executeTool } from "./toolCalls.js";
import { readFile, writeFile } from "node:fs/promises";
import { model } from "./modelSelector.js";

const ollama = new Ollama();



export async function loadHistory(file: string): Promise<Message[]> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return []; // File does not exist, new conversation
  }
}

export async function saveHistory(file: string, messages: Message[]) {
  await writeFile(file, JSON.stringify(messages, null, 2));
}

export async function chatReply(
  messages: Message[],
  depth = 0,
): Promise<Message> {
  if (depth > 5) {
    throw new Error("Tool call recursion limit exceeded");
  }

  const res = await ollama.chat({
    model: model,
    messages,
    tools: toolList,
    stream: true,
  });

  let content = "";
  const toolCalls: ToolCall[] = [];

  for await (const chunk of res) {
    if (chunk.message.content) {
      process.stdout.write(chunk.message.content);
      content += chunk.message.content;
    }
    if (chunk.message.tool_calls?.length) {
      for (const toolCall of chunk.message.tool_calls) {
        toolCalls.push(toolCall);
      }
    }
  }

  process.stdout.write("\n");

  const finalMessage: Message = {
    role: "assistant",
    content,
  };
  if (toolCalls.length > 0) {
    finalMessage.tool_calls = toolCalls;
  }

  // Push the assistant turn (with any tool_calls) BEFORE tool responses,
  // so the model sees call -> result pairs in order.
  messages.push(finalMessage);

  if (toolCalls.length > 0) {
    for (const call of toolCalls) {
      const result = await executeTool(
        call.function.name,
        call.function.arguments as Record<string, unknown>,
      );
      messages.push({
        role: "tool",
        tool_name: call.function.name,
        content: result,
      });
    }
    // Let the model produce a final answer now that it sees the tool results.
    return chatReply(messages, depth + 1);
  }

  return finalMessage;
}