// src/workflow.ts
import { askLLM } from "./ai";
import { ChatMessage, Env } from "./types";

/**
 * Get the most recent user message.
 */
function getLastUserMessage(history: ChatMessage[]): string {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === "user") return history[i].content;
  }
  return "";
}

/**
 * Step 1: classify user's intent.
 * We deliberately keep the output tiny so we can feed it back into step 2.
 */
async function classifyIntent(env: Env, text: string): Promise<string> {
  const classifyPrompt: ChatMessage[] = [
    {
      role: "system",
      content:
        "Classify the user's request as exactly one of: billing, bug, feature request, other. Only return that one word or phrase."
    },
    { role: "user", content: text }
  ];

  const raw = await askLLM(env, classifyPrompt);
  return raw.trim().toLowerCase();
}

/**
 * Step 2: produce a helpful response using:
 * - full running history
 * - the issue classification
 *
 * This is our 'workflow logic': multiple AI steps, with coordination.
 */
async function draftSupportReply(
  env: Env,
  history: ChatMessage[],
  issueType: string
): Promise<string> {
  const systemMsg: ChatMessage = {
    role: "system",
    content: [
      "You are a calm, practical support assistant.",
      `The issue category is: ${issueType}.`,
      "Acknowledge the issue, suggest first troubleshooting steps, and ask for any missing details.",
      "Do not invent account-specific data."
    ].join("\n")
  };

  const convo: ChatMessage[] = [systemMsg, ...history];
  return askLLM(env, convo);
}

/**
 * runWorkflowStep:
 * 1. Classify intent (billing / bug / feature request / other)
 * 2. Generate final assistant reply
 */
export async function runWorkflowStep(
  env: Env,
  history: ChatMessage[]
): Promise<string> {
  const latestUserText = getLastUserMessage(history);
  const intent = await classifyIntent(env, latestUserText);
  const reply = await draftSupportReply(env, history, intent);
  return reply;
}
