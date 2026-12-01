import type { ApiError } from '@eps/contracts';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiException } from './api.exception.js';
import { codeForStatus } from './error-status.js';

/** Every error leaves the API as `{ code, message }` from the contracts. */
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const [status, body] = this.toApiError(exception);
    response.status(status).json(body);
  }

  private toApiError(exception: unknown): [number, ApiError] {
    if (exception instanceof ApiException) {
      return [exception.getStatus(), exception.toBody()];
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return [status, { code: codeForStatus(status), message: exception.message }];
    }
    this.logger.error(exception);
    return [
      HttpStatus.INTERNAL_SERVER_ERROR,
      { code: 'internal_error', message: 'Internal server error' },
    ];
  }
}
