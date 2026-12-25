import type { Adapter, Message, Tool } from "./types.js";

// Ask the model; run any tools it requests; repeat until it gives a final answer.
export async function runAgent(
  adapter: Adapter,
  model: string,
  tools: Tool[],
  messages: Message[],
): Promise<void> {
  for (let step = 0; step < 100; step++) {
    // Text streams straight to the terminal through onText.
    const reply = await adapter.chat(model, messages, tools, (text) =>
      process.stdout.write(text),
    );
    messages.push(reply);
    if (reply.content) process.stdout.write("\n");
    if (!reply.toolCalls?.length) return;

    for (const call of reply.toolCalls) {
      const tool = tools.find((t) => t.name === call.name);
      const result = tool ? await tool.run(call.arguments) : `Error: unknown tool '${call.name}'`;
      messages.push({ role: "tool", content: result, toolCallId: call.id });
    }
  }
  throw new Error("Too many tool calls");
}
