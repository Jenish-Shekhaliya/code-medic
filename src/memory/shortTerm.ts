/**
 * In-memory short-term conversation buffer per session.
 * Use for recent context within a single thread/session.
 */

export type StoredMessage = { role: "user" | "assistant"; content: string };

const sessions = new Map<string, StoredMessage[]>();

const MAX_MESSAGES_PER_SESSION = 20;

export function getConversation(sessionId: string): StoredMessage[] {
  return sessions.get(sessionId) ?? [];
}

export function appendMessage(
  sessionId: string,
  message: StoredMessage
): void {
  let history = sessions.get(sessionId);
  if (!history) {
    history = [];
    sessions.set(sessionId, history);
  }
  history.push(message);
  if (history.length > MAX_MESSAGES_PER_SESSION) {
    history.splice(0, history.length - MAX_MESSAGES_PER_SESSION);
  }
}

export function clearSession(sessionId: string): void {
  sessions.delete(sessionId);
}
