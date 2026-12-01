import {
  apiRoutes,
  interactionRequestSchema,
  profileRequestSchema,
  type QuizAnswers,
  recoRequestSchema,
  type RecoResponse,
} from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { recommend } from '../reco/score';
import { recordStamp } from '../session';
import { parseBody } from './http';

/** CLAUDE.md "Ștampilele": "Universul tău" needs at least one quiz answer. */
function hasAnswer({ energy, group, sound }: QuizAnswers): boolean {
  return energy !== undefined || group !== undefined || sound.length > 0;
}

export const profileHandlers = [
  http.post(apiRoutes.saveProfile.path, async ({ request }) => {
    const body = await parseBody(request, profileRequestSchema);
    if (body.error) return body.error;
    if (hasAnswer(body.data.answers)) recordStamp('universe');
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
