import type { ErrorCode } from '@eps/contracts';
import { HttpStatus } from '@nestjs/common';

export const ERROR_STATUS: Record<ErrorCode, HttpStatus> = {
  validation_failed: HttpStatus.BAD_REQUEST,
  unauthorized: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  not_found: HttpStatus.NOT_FOUND,
  sold_out: HttpStatus.CONFLICT,
  hold_expired: HttpStatus.GONE,
  already_extended: HttpStatus.CONFLICT,
  already_used: HttpStatus.CONFLICT,
  payment_failed: HttpStatus.PAYMENT_REQUIRED,
  limit_reached: HttpStatus.CONFLICT,
  rate_limited: HttpStatus.TOO_MANY_REQUESTS,
  internal_error: HttpStatus.INTERNAL_SERVER_ERROR,
  service_unavailable: HttpStatus.SERVICE_UNAVAILABLE,
};

/** For HttpExceptions thrown by Nest or libraries, which carry a status but no code. */
export function codeForStatus(status: number): ErrorCode {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404 || status === 405) return 'not_found';
  if (status === 429) return 'rate_limited';
  if (status === 503) return 'service_unavailable';
  return status < 500 ? 'validation_failed' : 'internal_error';
}
