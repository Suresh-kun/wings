import { select } from "@inquirer/prompts";
import { createAdapter } from "../adapters/index.js";
import { providers } from "../config.js";

export function createModel(provider: string, model?: string) {
  const config = providers[provider]!;
  return { provider, adapter: createAdapter(config), model: model ?? config.model };
}

export async function chooseModel(current: { provider: string }) {
  const provider = await select({
    message: "Provider?",
    choices: Object.keys(providers),
    default: current.provider,
  });

  const config = providers[provider]!;
  const adapter = createAdapter(config);
  const models = await adapter.listModels().catch(() => [config.model]);
  const model = await select({
    message: `Model (${provider})?`,
    choices: models,
    default: config.model,
  });

  return { provider, adapter, model };
}
