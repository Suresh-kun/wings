// Adapter for any OpenAI-compatible API (OpenAI, Groq, Ollama, OpenRouter, ...).
import OpenAI from "openai";
import type { Adapter, Message, Tool } from "../core/types.js";

export function openAIAdapter(baseURL: string, apiKey: string): Adapter {
  const client = new OpenAI({ baseURL, apiKey });

  return {
    async listModels() {
      return (await client.models.list()).data.map((m) => m.id);
    },

    async chat(model, messages, tools, onText) {
      const request: OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming = {
        model,
        messages: messages.map(toOpenAIMessage),
        stream: true,
      };
      if (tools.length > 0) request.tools = tools.map(toOpenAITool);

      const stream = await client.chat.completions.create(request);
      let content = "";
      const raw: { id: string; name: string; args: string }[] = [];

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (!delta) continue;

        if (delta.content) {
          content += delta.content;
          onText?.(delta.content);
        }

        // Tool calls arrive in pieces, matched by their index.
        for (const part of delta.tool_calls ?? []) {
          let call = raw[part.index];
          if (!call) {
            call = { id: "", name: "", args: "" };
            raw[part.index] = call;
          }
          if (part.id) call.id = part.id;
          if (part.function?.name) call.name += part.function.name;
          if (part.function?.arguments) call.args += part.function.arguments;
        }
      }

      const toolCalls = raw
        .filter((call) => call !== undefined)
        .map((call) => ({ id: call.id, name: call.name, arguments: parseArgs(call.args) }));

      const reply: Message = { role: "assistant", content };
      if (toolCalls.length > 0) reply.toolCalls = toolCalls;
      return reply;
    },
  };
}

function toOpenAIMessage(m: Message): OpenAI.Chat.ChatCompletionMessageParam {
  if (m.role === "tool") {
    return { role: "tool", tool_call_id: m.toolCallId ?? "", content: m.content };
  }
  if (m.role === "assistant" && m.toolCalls?.length) {
    return {
      role: "assistant",
      content: m.content || null,
      tool_calls: m.toolCalls.map((c) => ({
        id: c.id,
        type: "function",
        function: { name: c.name, arguments: JSON.stringify(c.arguments) },
      })),
    };
  }
  return { role: m.role, content: m.content };
}

function toOpenAITool(tool: Tool): OpenAI.Chat.ChatCompletionTool {
  return {
    type: "function",
    function: { name: tool.name, description: tool.description, parameters: tool.parameters },
  };
}

function parseArgs(text: string): Record<string, unknown> {
  try {
    const value = JSON.parse(text || "{}");
    if (value && typeof value === "object") return value;
  } catch {
    // fall through
  }
  return {};
}
