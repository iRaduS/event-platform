import { DROP_TOKEN_TTL_SECONDS, type DropTokenResponse } from '@eps/contracts';

const tokens = new Map<string, { tierId: string; expiresAt: number }>();

/** POST /drops/:tierId/token: admits this session to one hold on one drop tier for 2 minutes. */
export function issueDropToken(tierId: string): DropTokenResponse {
  const token = crypto.randomUUID();
  const expiresAt = Date.now() + DROP_TOKEN_TTL_SECONDS * 1000;
  tokens.set(token, { tierId, expiresAt });
  return { token, expiresAt: new Date(expiresAt).toISOString() };
}

export function verifyDropToken(token: string | undefined, tierId: string): boolean {
  const entry = token ? tokens.get(token) : undefined;
  return entry?.tierId === tierId && entry.expiresAt > Date.now();
}
