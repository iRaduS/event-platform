import { createContext, use } from 'react';

export interface NovaApi {
  /** Sends a question; a question still running is aborted first. */
  ask: (question: string) => void;
}

export const NovaContext = createContext<NovaApi | null>(null);

export function useNova(): NovaApi {
  const api = use(NovaContext);
  if (!api) throw new Error('useNova needs a NovaProvider above it');
  return api;
}
