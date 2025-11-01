# cf_ai_support_assistant

An AI-powered support assistant running entirely on Cloudflare’s stack.

## What it does

- Realtime chat interface in the browser (`public/index.html`, `public/chat.js`)
- Cloudflare Worker handles `/chat` and upgrades it to a WebSocket
- A Durable Object (`SessionDO`) owns the chat session:
  - Stores and restores conversation history (stateful memory)
  - Responds in realtime over the socket
- A lightweight workflow (`src/workflow.ts`) calls Workers AI to:
  1. Classify the user’s issue (billing / bug / feature request / other)
  2. Generate a helpful reply using that classification and the full chat history

This hits all requirements in the Cloudflare internship AI assignment:
- **LLM**: via `env.AI.run(...)` in `src/ai.ts`
- **Workflow / coordination**: multi-step logic in `src/workflow.ts`
- **User input via chat / voice**: browser UI + WebSocket
- **Memory / state**: Durable Object storage of the running session

## Architecture Overview

### Frontend (`/public`)
- `index.html`: minimal UI (log, input box, status line)
- `chat.js`: opens a WebSocket to `/chat`, appends `[you]` and assistant/system messages to the log

### Worker (`src/worker.ts`)
- Serves `/chat` (WebSocket upgrade) and `/health`
- Creates a new Durable Object instance per session using `env.SESSION_DO`
- Exports the `SessionDO` class so Wrangler can bind it

### Durable Object (`src/session-do.ts`)
- Accepts the WebSocket connection
- Loads/saves chat history in `state.storage`
- For every user message:
  - Appends it to memory
  - Calls `runWorkflowStep(...)`
  - Sends the AI-driven reply back to the browser
- On first connect, sends either:
  - `"New session. Tell me what issue you're having."`
  - or `"Session restored. Continue where you left off."`

### AI + workflow
- `src/ai.ts`: wraps `env.AI.run(model, { messages })` so we can talk to Workers AI (Llama 3.x style instruct model)
- `src/workflow.ts`:
  - Step 1: classify latest user message into `billing`, `bug`, `feature request`, or `other`
  - Step 2: generate a support-style answer using that classification and conversation context
- This shows coordination / reasoning, not just “call the model once”

### Types
- `src/types.ts`: shared `Env`, `ChatMessage`, etc.

### Config / infra
- `wrangler.toml`:
  - `main = "src/worker.ts"`
  - `[ai]` binding → exposes Workers AI to `env.AI`
  - `[[durable_objects.bindings]]` → binds the Durable Object class `SessionDO`
  - `[assets]` → serves static frontend files from `/public`
- `tsconfig.json`:
  - Uses `@cloudflare/workers-types` so TypeScript knows about `DurableObjectState`, `WebSocketPair`, etc.
- `package.json`:
  - Uses Wrangler v4
  - `"dev": "npx wrangler dev --local"`
  - `"deploy": "npx wrangler deploy"`

## Running locally

```bash
npm install
npx wrangler dev --local
