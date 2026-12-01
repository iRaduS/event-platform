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

export async function getJson<T>(
  path: string,
  schema: ResponseSchema<T>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(path, { headers: { Accept: 'application/json' }, signal });
  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new ApiRequestError(response.status, apiErrorSchema.safeParse(data).data);
  }
  return schema.parse(data);
}
