import type { ApiError, ErrorCode, ErrorIssue } from '@eps/contracts';
import { HttpException } from '@nestjs/common';
import { ERROR_STATUS } from './error-status.js';

/** Throw this from services: the status follows from the code, the body is the shared error body. */
export class ApiException extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly issues?: ErrorIssue[],
  ) {
    super(message, ERROR_STATUS[code]);
  }

  toBody(): ApiError {
    return this.issues
      ? { code: this.code, message: this.message, issues: this.issues }
      : { code: this.code, message: this.message };
  }
}
