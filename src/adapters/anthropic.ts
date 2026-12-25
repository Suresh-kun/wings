// Adapter for Anthropic's Messages API.
// Differences from OpenAI:
// - system prompt is a separate top-level field
// - content is a list of blocks (text, tool_use, tool_result)
// - tool results are sent as a "user" message
import Anthropic from "@anthropic-ai/sdk";
import type { Adapter, Message, Tool } from "../core/types.js";

export function anthropicAdapter(apiKey: string): Adapter {
  const client = new Anthropic({ apiKey });

  return {
    async listModels() {
      const models: string[] = [];
      for await (const model of client.models.list()) models.push(model.id);
      return models;
    },

    async chat(model, messages, tools, onText) {
      const system = messages
        .filter((m) => m.role === "system")
        .map((m) => m.content)
        .join("\n");

      const stream = client.messages.stream({
        model,
        max_tokens: 4096,
        ...(system ? { system } : {}),
        messages: toAnthropicMessages(messages),
        ...(tools.length > 0 ? { tools: tools.map(toAnthropicTool) } : {}),
      });

      stream.on("text", (text) => onText?.(text));
      const res = await stream.finalMessage();

      let content = "";
      const toolCalls: { id: string; name: string; arguments: Record<string, unknown> }[] = [];

      for (const block of res.content) {
        if (block.type === "text") content += block.text;
        if (block.type === "tool_use") {
          toolCalls.push({
            id: block.id,
            name: block.name,
            arguments: block.input as Record<string, unknown>,
          });
        }
      }

      const reply: Message = { role: "assistant", content };
      if (toolCalls.length > 0) reply.toolCalls = toolCalls;
      return reply;
    },
  };
}

function toAnthropicMessages(messages: Message[]): Anthropic.Messages.MessageParam[] {
  const result: Anthropic.Messages.MessageParam[] = [];

  // Merge blocks with the previous message when the role is the same
  // (Anthropic expects tool results grouped in one user message).
  function add(role: "user" | "assistant", blocks: Anthropic.Messages.ContentBlockParam[]) {
    const last = result[result.length - 1];
    if (last && last.role === role && Array.isArray(last.content)) {
      (last.content as Anthropic.Messages.ContentBlockParam[]).push(...blocks);
    } else {
      result.push({ role, content: blocks });
    }
  }

  for (const m of messages) {
    if (m.role === "system") continue;

    if (m.role === "tool") {
      add("user", [
        { type: "tool_result", tool_use_id: m.toolCallId ?? "", content: m.content },
      ]);
    } else if (m.role === "assistant" && m.toolCalls?.length) {
      const blocks: Anthropic.Messages.ContentBlockParam[] = [];
      if (m.content) blocks.push({ type: "text", text: m.content });
      for (const call of m.toolCalls) {
        blocks.push({
          type: "tool_use",
          id: call.id,
          name: call.name,
          input: call.arguments,
        });
      }
      add("assistant", blocks);
    } else {
      add(m.role === "assistant" ? "assistant" : "user", [{ type: "text", text: m.content }]);
    }
  }

  return result;
}

function toAnthropicTool(tool: Tool): Anthropic.Messages.Tool {
  return {
    name: tool.name,
    description: tool.description,
    input_schema: { type: "object", ...tool.parameters } as Anthropic.Messages.Tool.InputSchema,
  };
}
