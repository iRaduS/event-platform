import {
  type ApiError,
  apiRoutes,
  interactionRequestSchema,
  profileRequestSchema,
  recoRequestSchema,
  type RecoResponse,
} from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { recommend } from '../reco/score';
import { recordStamp } from '../session';

interface BodySchema<T> {
  safeParse(
    data: unknown,
  ): { success: true; data: T } | { success: false; error: { message: string } };
}

/** Validates the body with the same contract the API uses; a mismatch answers 400. */
async function parseBody<T>(request: Request, schema: BodySchema<T>) {
  const parsed = schema.safeParse(await request.json());
  if (parsed.success) return { data: parsed.data };
  const error: ApiError = { code: 'validation_failed', message: parsed.error.message };
  return { error: HttpResponse.json(error, { status: 400 }) };
}

export const profileHandlers = [
  http.post(apiRoutes.saveProfile.path, async ({ request }) => {
    const body = await parseBody(request, profileRequestSchema);
    if (body.error) return body.error;
    recordStamp('universe');
    return HttpResponse.json(body.data);
  }),
  http.post(apiRoutes.recordInteraction.path, async ({ request }) => {
    const body = await parseBody(request, interactionRequestSchema);
    return body.error ?? new HttpResponse(null, { status: 204 });
  }),
  http.post(apiRoutes.recommend.path, async ({ request }) => {
    const body = await parseBody(request, recoRequestSchema);
    if (body.error) return body.error;
    recordStamp('landing');
    const response: RecoResponse = { items: recommend(body.data), source: 'fallback' };
    return HttpResponse.json(response);
  }),
];
