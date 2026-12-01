import { type ApiError, apiRoutes } from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { MOCK_EVENTS } from '../fixtures/catalog';
import { passport } from '../session';

export const catalogHandlers = [
  http.get(apiRoutes.listEvents.path, () => HttpResponse.json({ items: MOCK_EVENTS })),
  http.get(apiRoutes.getEvent.path, ({ params }) => {
    const event = MOCK_EVENTS.find((e) => e.id === params.id);
    if (event) return HttpResponse.json(event);
    const error: ApiError = { code: 'not_found', message: 'Event not found' };
    return HttpResponse.json(error, { status: 404 });
  }),
  http.get(apiRoutes.getPassport.path, () => HttpResponse.json(passport())),
];
