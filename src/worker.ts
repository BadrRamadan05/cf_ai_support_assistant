// src/worker.ts
import { Env } from "./types";
import { SessionDO } from "./session-do";

// THIS IS CRITICAL:
// We MUST export the Durable Object class from the same module as the Worker entrypoint.
// Wrangler uses this to satisfy class_name = "SessionDO" in wrangler.toml.
export { SessionDO };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle chat WebSocket upgrade
    if (url.pathname === "/chat" && request.headers.get("Upgrade") === "websocket") {
      // Each connection gets its own Durable Object instance (simple demo approach)
      const sessionId = crypto.randomUUID();

      // Create/get DO instance for that ID
      const id = env.SESSION_DO.idFromName(sessionId);
      const stub = env.SESSION_DO.get(id);

      // Hand off the upgrade request to that DO
      return stub.fetch(request);
    }

    // Health check for debugging
    if (url.pathname === "/health") {
      return new Response(
        JSON.stringify({
          ok: true,
          message: "Worker is running. /chat will upgrade to WebSocket.",
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        }
      );
    }

    // Everything else:
    // - static assets (/) are served from /public via wrangler.toml [assets]
    // - unknown dynamic paths: 404
    return new Response("Not found", { status: 404 });
  },
};
