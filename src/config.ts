// Model providers. Add any OpenAI-compatible provider here.
import "dotenv/config";

export const providers: Record<
  string,
  { kind: "openai" | "anthropic"; baseURL: string; apiKey: string; model: string }
> = {
  groq: {
    kind: "openai",
    baseURL: "https://api.groq.com/openai/v1",
    apiKey: process.env.GROQ_API_KEY ?? "",
    model: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
  },
  ollama: {
    kind: "openai",
    baseURL: `${process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434"}/v1`,
    apiKey: "ollama",
    model: process.env.OLLAMA_MODEL ?? "qwen2.5:3b",
  },
  anthropic: {
    kind: "anthropic",
    baseURL: "",
    apiKey: process.env.ANTHROPIC_API_KEY ?? "",
    model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
  },
};
