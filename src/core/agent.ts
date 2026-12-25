import type { Adapter, Message, Tool } from "./types.js";

const SAFE = new Set(["git status", "git diff", "git log", "dir", "pwd"]);

// Allow only chains where every subcommand is exactly a known-safe command.
function isSafeCommand(command: string): boolean {
  return command
    .split(/&&|\|\||[;|&]/)
    .map((part) => part.trim())
    .every((part) => SAFE.has(part));
}

// Ask the model; run any tools it requests; repeat until it gives a final answer.
export async function runAgent(
  adapter: Adapter,
  model: string,
  tools: Tool[],
  messages: Message[],
  confirm?: (command: string) => Promise<boolean>,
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

      if (tool?.name === "run_shell") {
        const command = String(call.arguments.command ?? "").trim();
        if (!isSafeCommand(command)) {
          const allowed = confirm ? await confirm(command) : false;
          if (!allowed) {
            messages.push({
              role: "tool",
              content: "User denied this command.",
              toolCallId: call.id,
            });
            continue;
          }
        }
      }

      const result = tool ? await tool.run(call.arguments) : `Error: unknown tool '${call.name}'`;
      messages.push({ role: "tool", content: result, toolCallId: call.id });
    }
  }
  throw new Error("Too many tool calls");
}
