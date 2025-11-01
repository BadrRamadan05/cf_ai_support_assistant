// src/ai.ts
import { Env, ChatMessage } from "./types";

// Pick a Workers AI instruct model that's available in Workers AI.
// This string matches how Cloudflare exposes Llama-style instruct models.
// Using an 8B-ish tier model is cheaper/faster and totally fine for internship scope.
const MODEL_ID = "@cf/meta/llama-3.1-8b-instruct-fast";

export async function askLLM(
  env: Env,
  messages: ChatMessage[]
): Promise<string> {
  // Workers AI chat-style call.
  // Cloudflare's Workers AI binding exposes `env.AI.run(model, {...})`
  // with { messages } for instruct/chat models.
  const result = await env.AI.run(MODEL_ID, {
    messages,
    stream: false
  });

  // Try to normalize the output so we always return plain text
  if (result && typeof result.response === "string") {
    return result.response;
  }

  if (typeof result === "string") {
    return result;
  }

  return JSON.stringify(result);
}
