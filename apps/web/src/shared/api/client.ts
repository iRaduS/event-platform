import { type ApiError, apiErrorSchema } from '@eps/contracts';

/** Any contracts schema: the response is validated before it reaches a component. */
interface ResponseSchema<T> {
  parse(data: unknown): T;
}

/** A non-2xx answer; `body` is the shared error body when the API sent one. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly body: ApiError | undefined;

  constructor(status: number, body: ApiError | undefined) {
    super(body?.message ?? `Request failed with status ${status}`);
    this.name = 'ApiRequestError';
    this.status = status;
    this.body = body;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

async function request(path: string, { method = 'GET', body, headers, signal }: RequestOptions) {
  const hasBody = body !== undefined;
  const response = await fetch(path, {
    method,
    signal,
    headers: {
      Accept: 'application/json',
      ...(hasBody && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new ApiRequestError(response.status, apiErrorSchema.safeParse(data).data);
  }
  return data;
}

export async function getJson<T>(
  path: string,
  schema: ResponseSchema<T>,
  signal?: AbortSignal,
): Promise<T> {
  return schema.parse(await request(path, { signal }));
}

export async function postJson<T>(
  path: string,
  body: unknown,
  schema: ResponseSchema<T>,
  signal?: AbortSignal,
): Promise<T> {
  return schema.parse(await request(path, { method: 'POST', body, signal }));
}

/** Any method, with extra headers such as `Idempotency-Key`. */
export async function sendJson<T>(
  path: string,
  options: RequestOptions,
  schema: ResponseSchema<T>,
): Promise<T> {
  return schema.parse(await request(path, options));
}

/** For routes that answer 204. */
export async function postNoContent(path: string, body: unknown): Promise<void> {
  await request(path, { method: 'POST', body });
}

export async function deleteNoContent(path: string): Promise<void> {
  await request(path, { method: 'DELETE' });
}

/** The shared error code of a failed request, if the API sent one. */
export function errorCodeOf(error: unknown): ApiError['code'] | undefined {
  return error instanceof ApiRequestError ? error.body?.code : undefined;
}

/** A 404: the thing is gone, so retrying will not bring it back (unlike a network error). */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === 404;
}

/** React Query `retry`: transient failures twice, a 404 never. */
export function retryUnlessNotFound(failures: number, error: unknown): boolean {
  return failures < 2 && !isNotFound(error);
}

/** Fills the `:param` segments of a contracts path. */
export function pathWith(path: string, params: Record<string, string>): string {
  return path.replace(/:(\w+)/g, (segment, name: string) =>
    encodeURIComponent(params[name] ?? segment),
  );
}
