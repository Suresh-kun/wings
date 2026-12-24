// modelSelector.ts
import "dotenv/config";
import OpenAI from "openai";
import { select } from "@inquirer/prompts";

const PROVIDERS = {
  groq: {
    url: "https://api.groq.com/openai/v1",
    model: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
  },
  ollama: {
    url: `${process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434"}/v1`,
    model: process.env.OLLAMA_MODEL ?? "qwen2.5:3b",
  },
} as const;

type ProviderName = keyof typeof PROVIDERS;

const getKey = (p: ProviderName) =>
  p === "groq" ? (process.env.GROQ_API_KEY ?? "") : "ollama";

export let currentProvider: ProviderName = (process.env.GROQ_API_KEY ? "groq" : "ollama") as ProviderName;

export let client = new OpenAI({ baseURL: PROVIDERS[currentProvider].url, apiKey: getKey(currentProvider) });
export let model = PROVIDERS[currentProvider].model;

export async function pickProvider() {
  currentProvider = (await select({
    message: "Provider?",
    choices: Object.keys(PROVIDERS),
    default: currentProvider,
  })) as ProviderName;

  const key = getKey(currentProvider);
  if (!key) {
    console.error(`Missing API key for ${currentProvider}. Set GROQ_API_KEY in .env.`);
    return currentProvider;
  }
  client = new OpenAI({ baseURL: PROVIDERS[currentProvider].url, apiKey: key });
  return currentProvider;
}

export async function pickModel() {
  const models = (await client.models.list()).data.map((m) => m.id);
  model = await select({
    message: `Model (${currentProvider})?`,
    choices: models,
    default: model,
  });
  return model;
}