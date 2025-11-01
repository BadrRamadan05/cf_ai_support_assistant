// src/session-do.ts
import { Env, ChatMessage, OutgoingEvent } from "./types";
import { runWorkflowStep } from "./workflow";

export class SessionDO {
  private state: DurableObjectState; // storage & lifecycle for this Durable Object instance
  private env: Env;                  // Cloudflare bindings like AI and SESSION_DO namespace

  private sockets: WebSocket[] = []; // active WebSocket connections
  private history: ChatMessage[] = []; // chat transcript for this session

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }

  // Called when the Worker does stub.fetch(request)
  async fetch(request: Request): Promise<Response> {
    const isUpgrade = request.headers.get("Upgrade") === "websocket";

    if (isUpgrade) {
      // Create a WS pair (client <-> server)
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];

      // Attach listeners to the server side we control
      this.attachSocket(server);

      // Give the client side back to the Worker to finish the upgrade
      return new Response(null, {
        status: 101,
        webSocket: client,
      });
    }

    // Fallback for normal HTTP requests to this Durable Object
    return new Response(
      JSON.stringify({
        ok: true,
        note: "Durable Object backing one chat session.",
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }

  // Handle a newly attached WebSocket (from the browser)
  private async attachSocket(ws: WebSocket) {
    ws.accept();
    this.sockets.push(ws);

    // Load previous chat history from storage once
    if (this.history.length === 0) {
      const stored = (await this.state.storage.get("history")) as
        | ChatMessage[]
        | undefined;
      if (stored && Array.isArray(stored)) {
        this.history = stored;
      }
    }

    // Greet: restored session vs new session
    try {
      const greeting: OutgoingEvent = this.history.length
        ? { from: "system", text: "Session restored. Continue where you left off." }
        : { from: "system", text: "New session. Tell me what issue you're having." };

      ws.send(JSON.stringify(greeting));
    } catch {
      this.dropSocket(ws);
    }

    // Incoming message from browser
    ws.addEventListener("message", async (evt: MessageEvent) => {
      const userText = evt.data?.toString() ?? "";

      // 1. Save user message
      this.history.push({ role: "user", content: userText });

      // 2. Classify + generate reply
      const aiReply = await runWorkflowStep(this.env, this.history);

      // 3. Save assistant reply
      this.history.push({ role: "assistant", content: aiReply });

      // 4. Persist memory so reconnects keep context
      await this.state.storage.put("history", this.history);

      // 5. Send reply back to this client
      const payload: OutgoingEvent = { from: "assistant", text: aiReply };
      try {
        ws.send(JSON.stringify(payload));
      } catch {
        this.dropSocket(ws);
      }
    });

    // Cleanup listeners
    ws.addEventListener("close", () => this.dropSocket(ws));
    ws.addEventListener("error", () => this.dropSocket(ws));
  }

  // Remove WS from active list, close it if needed
  private dropSocket(ws: WebSocket) {
    this.sockets = this.sockets.filter((s) => s !== ws);
    try {
      ws.close();
    } catch {
      // ignore
    }
  }
}
