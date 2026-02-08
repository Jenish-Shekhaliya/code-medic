import { openai } from "../../llm/openai";
import { SUPPORT_AGENT_PROMPT } from "./prompt";
import { Ticket } from "../../contracts/ticket";
import { getConversation, appendMessage } from "../../memory/shortTerm";
import { normalizeTicket } from "../../tools/database.tool";

export type RunSupportAgentOptions = {
  /** If provided, conversation history for this session is used and updated */
  sessionId?: string;
};

export async function runSupportAgent(
  userMessage: string,
  options: RunSupportAgentOptions = {}
): Promise<Ticket | { clarification: string }> {
  const { sessionId } = options;

  const history = sessionId ? getConversation(sessionId) : [];
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: SUPPORT_AGENT_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: userMessage },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.2,
    messages,
  });

  const content = response.choices[0].message.content?.trim();

  if (!content) {
    throw new Error("Empty response from Support Agent");
  }

  if (sessionId) {
    appendMessage(sessionId, { role: "user", content: userMessage });
    appendMessage(sessionId, { role: "assistant", content });
  }

  // If the agent asks a question instead of returning JSON
  if (!content.startsWith("{")) {
    return { clarification: content };
  }

  try {
    const raw = JSON.parse(content) as Record<string, unknown>;
    return normalizeTicket(raw);
  } catch (err) {
    throw new Error("Invalid JSON from Support Agent");
  }
}
