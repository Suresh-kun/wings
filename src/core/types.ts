// The 3 universal types used everywhere in the app.

export interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  toolCalls?: { id: string; name: string; arguments: Record<string, unknown> }[];
  toolCallId?: string;
}

export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  run(args: Record<string, unknown>): Promise<string>;
}

export interface Adapter {
  listModels(): Promise<string[]>;
  chat(
    model: string,
    messages: Message[],
    tools: Tool[],
    onText?: (text: string) => void,
  ): Promise<Message>;
}
