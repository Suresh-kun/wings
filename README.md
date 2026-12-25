# wings (minimal)

A tiny terminal coding agent.

- **Adapters** (`src/adapters/`): translate our simple `Message`/`Tool` types
  to/from a model provider and stream text back through `onText`.
  - `openai.ts` works with any OpenAI-compatible API (OpenAI, Groq, Ollama, ...)
  - `anthropic.ts` works with Anthropic's Messages API
  - `index.ts` picks one based on `provider.kind` in `src/config.ts`
- **MCP** (`src/tools/mcp.ts`): connects to an MCP server over HTTP, wraps each
  server tool as our `Tool` type; `tool.run(args)` calls `client.callTool(...)`.
  GitHub's MCP tools are loaded in `src/tools/index.ts` when `GITHUB_TOKEN` is set.

Agent loop (`src/core/agent.ts`): ask model → if it wants tools, run them →
send results back → repeat until it answers with text.

Files:
- `src/index.ts` — chat loop + history file
- `src/config.ts` — providers
- `src/core/types.ts` — `Message`, `Tool`, `Adapter`
- `src/core/agent.ts` — model ↔ tool loop
- `src/adapters/` — OpenAI-compatible + Anthropic adapters
- `src/tools/` — built-in tools, MCP client, tool loader
- `src/ui/` — banner and model picker
