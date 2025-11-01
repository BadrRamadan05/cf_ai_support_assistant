// src/types.ts

// Shape of the bindings on env.
// Wrangler v4 injects these based on wrangler.toml
export interface Env {
  AI: {
    run: (
      model: string,
      input: Record<string, unknown>
    ) => Promise<any>;
  };

  SESSION_DO: DurableObjectNamespace;
}

// A single chat turn (we store these in Durable Object memory)
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

// What we send back to the browser over WebSocket
export interface OutgoingEvent {
  from: "assistant" | "system";
  text: string;
}
