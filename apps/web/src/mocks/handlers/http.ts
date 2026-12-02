import type { ApiError, ErrorCode, Locale } from '@eps/contracts';
import { HttpResponse } from 'msw';

interface BodySchema<T> {
  safeParse(
    data: unknown,
  ): { success: true; data: T } | { success: false; error: { message: string } };
}

/** The API's status for each error code (apps/api/src/errors/error-status.ts). */
const STATUS: Partial<Record<ErrorCode, number>> = {
  validation_failed: 400,
  forbidden: 403,
  not_found: 404,
  sold_out: 409,
  already_extended: 409,
  already_used: 409,
  hold_expired: 410,
  payment_failed: 402,
  rate_limited: 429,
};

export function apiError(code: ErrorCode, message: string) {
  const error: ApiError = { code, message };
  return HttpResponse.json(error, { status: STATUS[code] ?? 500 });
}

/** Validates the body with the same contract the API uses; a mismatch answers 400. */
export async function parseBody<T>(request: Request, schema: BodySchema<T>) {
  const parsed = schema.safeParse(await request.json().catch(() => undefined));
  if (parsed.success) return { data: parsed.data };
  return { error: apiError('validation_failed', parsed.error.message) };
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Generated texts exist in both languages; the API picks one from Accept-Language (default ro). */
export function localeOf(request: Request): Locale {
  return request.headers.get('Accept-Language')?.toLowerCase().startsWith('en') ? 'en' : 'ro';
}
