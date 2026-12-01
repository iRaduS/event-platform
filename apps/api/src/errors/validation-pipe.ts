import type { ErrorIssue } from '@eps/contracts';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ApiException } from './api.exception.js';

/** The Standard Schema issue shape that zod reports through the pipe. */
interface SchemaIssue {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined;
}

function toErrorIssue(issue: SchemaIssue): ErrorIssue {
  const path = (issue.path ?? [])
    .map((segment) => String(typeof segment === 'object' ? segment.key : segment))
    .join('.');
  return { path, message: issue.message };
}

/** Validates parameters that declare a contracts schema (`@Body({ schema })`) and answers 400. */
export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues: readonly SchemaIssue[]) =>
      new ApiException('validation_failed', 'Request validation failed', issues.map(toErrorIssue)),
  });
}
