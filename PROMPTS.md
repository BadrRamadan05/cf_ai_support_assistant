# **PROMPTS.md**

This file documents all AI-assisted prompts used during the development of **cf_ai_support_assistant**.  
Each prompt supported a specific stage of design or implementation.  
All generated content was manually reviewed, refined, and rewritten to ensure originality and clarity.

---

## 🧠 **Prompt 1: Worker + Durable Object WebSocket**

**Purpose:**  
Establish the real-time backend foundation.  
The Worker upgrades the `/chat` endpoint to a WebSocket and hands the connection to a Durable Object that manages session state and persistent memory.

**Prompt Used:**  
> "Write a Cloudflare Worker in TypeScript that exposes a `/chat` endpoint which upgrades to a WebSocket. Hand that socket off to a Durable Object that keeps connection state and chat history. The Durable Object should broadcast replies back to the same socket and store history in `state.storage`."

**Result:**  
Created `src/worker.ts` and `src/session-do.ts` to handle live connections and maintain durable, per-session chat state.

---

## ⚙️ **Prompt 2: AI Binding Helper**

**Purpose:**  
Integrate **Cloudflare Workers AI** using the `env.AI.run()` binding.  
Encapsulate AI logic in a helper function that handles all LLM calls.

**Prompt Used:**  
> "Show me a minimal helper `askLLM(env, messages)` that calls `env.AI.run(model, { messages })` using a Workers AI binding. Assume `env.AI` comes from a `[ai]` binding in wrangler.toml with `binding = \"AI\"`. Return only the assistant text. The model should be an instruction-tuned Llama 3.x style model available on Workers AI."

**Result:**  
Implemented `src/ai.ts`, a clean abstraction that standardizes how AI requests and responses are processed across the app.

---

## 🧩 **Prompt 3: Workflow / Intent Classification**

**Purpose:**  
Add reasoning and multi-step coordination logic to simulate Cloudflare **Workflows**.  
This two-step process improves response quality and mimics structured AI orchestration.

**Prompt Used:**  
> "Give me a two-step workflow function for support triage. Step 1: classify the latest user message into billing / bug / feature request / other with a strict label. Step 2: generate a helpful support-style reply that references the classification and the running chat history. Output should be suitable to send back to the user."

**Result:**  
Implemented `src/workflow.ts`, giving the system contextual awareness and response adaptation through classification + response generation.

---

## 💬 **Prompt 4: Frontend Chat UI**

**Purpose:**  
Design a simple, responsive web interface for real-time communication.  
The UI connects to the Worker over WebSocket without any frontend frameworks.

**Prompt Used:**  
> "Create a super simple HTML+JS frontend with a message log, an input box, and a Send button. It should connect to `wss://.../chat`, append `[you]` when I send a message, and append `[assistant]` when it receives a reply. Keep styling minimal but not ugly. No frameworks."

**Result:**  
Built `public/index.html` and `public/chat.js` — a clean, intuitive interface that lets users interact live with the AI backend.

---

## ✅ **Notes**

- Each prompt served as a guided outline, not a final implementation.  
- All outputs were rewritten, organized, and commented for clarity and originality.  
- The final project demonstrates practical understanding of **Cloudflare Workers**, **Durable Objects**, **Workers AI**, and **real-time workflows**.

---
