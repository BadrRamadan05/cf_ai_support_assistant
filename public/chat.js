const logEl = document.getElementById("log");
const msgEl = document.getElementById("msg");
const btnEl = document.getElementById("send");
const statusEl = document.getElementById("status");

function appendLine(text, who = "") {
  const prefix = who ? `[${who}] ` : "";
  logEl.textContent += prefix + text + "\n";
  logEl.scrollTop = logEl.scrollHeight;
}

function setStatus(txt) {
  statusEl.textContent = txt;
}

const protocol = location.protocol === "https:" ? "wss:" : "ws:";
const wsUrl = protocol + "//" + location.host + "/chat";

let ws;

function connect() {
  ws = new WebSocket(wsUrl);

  ws.addEventListener("open", () => {
    setStatus("Connected ✅");
  });

  ws.addEventListener("message", (evt) => {
    try {
      const data = JSON.parse(evt.data);
      if (data && data.text) {
        appendLine(data.text, data.from || "assistant");
      }
    } catch {
      appendLine(evt.data.toString(), "assistant");
    }
  });

  ws.addEventListener("close", () => {
    setStatus("Disconnected ❌ (refresh to reconnect)");
  });

  ws.addEventListener("error", () => {
    setStatus("Error ❌");
  });
}

function sendMsg() {
  const text = msgEl.value.trim();
  if (!text) return;
  if (!ws || ws.readyState !== WebSocket.OPEN) return;

  appendLine(text, "you");
  ws.send(text);
  msgEl.value = "";
  msgEl.focus();
}

btnEl.addEventListener("click", sendMsg);
msgEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    sendMsg();
  }
});

connect();
