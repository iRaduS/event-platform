import { z } from 'zod';

/** Stable codes the UI translates; `message` is a developer-facing fallback. */
export const errorCodeSchema = z.enum([
  'validation_failed',
  'unauthorized',
  'forbidden',
  'not_found',
  'sold_out',
  'hold_expired',
  'already_extended',
  'already_used',
  'payment_failed',
  'limit_reached',
  'rate_limited',
  'internal_error',
  'service_unavailable',
]);

export const errorIssueSchema = z.object({
  path: z.string(),
  message: z.string(),
});

/** The one error body every route answers with. `issues` is set for `validation_failed` only. */
export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  message: z.string(),
  issues: z.array(errorIssueSchema).optional(),
});

export type ErrorCode = z.infer<typeof errorCodeSchema>;
export type ErrorIssue = z.infer<typeof errorIssueSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;
