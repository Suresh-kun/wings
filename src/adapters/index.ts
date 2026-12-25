import type { Adapter } from "../core/types.js";
import { anthropicAdapter } from "./anthropic.js";
import { openAIAdapter } from "./openai.js";

// Pick the adapter for a provider from config.ts.
export function createAdapter(provider: {
  kind: "openai" | "anthropic";
  baseURL: string;
  apiKey: string;
}): Adapter {
  if (provider.kind === "anthropic") {
    return anthropicAdapter(provider.apiKey);
  }
  return openAIAdapter(provider.baseURL, provider.apiKey);
}
