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

interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

async function request(path: string, { method = 'GET', body, signal }: RequestOptions) {
  const hasBody = body !== undefined;
  const response = await fetch(path, {
    method,
    signal,
    headers: hasBody
      ? { Accept: 'application/json', 'Content-Type': 'application/json' }
      : { Accept: 'application/json' },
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

/** For routes that answer 204. */
export async function postNoContent(path: string, body: unknown): Promise<void> {
  await request(path, { method: 'POST', body });
}

/** Fills the `:param` segments of a contracts path. */
export function pathWith(path: string, params: Record<string, string>): string {
  return path.replace(/:(\w+)/g, (segment, name: string) =>
    encodeURIComponent(params[name] ?? segment),
  );
}
