import type { AgentHistoryItem } from '@eps/contracts';

/** Earlier turns as plain text messages; a conversation must open with the person's message. */
export function toChatHistory(
  history: readonly AgentHistoryItem[],
): { role: 'user' | 'assistant'; content: string }[] {
  const firstUser = history.findIndex((item) => item.role === 'user');
  if (firstUser < 0) return [];
  return history.slice(firstUser).map((item) => ({ role: item.role, content: item.text }));
}
