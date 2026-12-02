import { apiRoutes, organizerEventCreateRequestSchema } from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { addEvent, eventsWithStock } from '../commerce/inventory';
import { generateEvent } from '../organizer/generate';
import { delay, localeOf, parseBody } from './http';

/** Long enough to show the Studio's loading state, like a template run on the server. */
const GENERATE_MS = 900;

export const organizerHandlers = [
  http.post(apiRoutes.createOrganizerEvent.path, async ({ request }) => {
    const body = await parseBody(request, organizerEventCreateRequestSchema);
    if (body.error) return body.error;
    const taken = new Set(eventsWithStock().map((e) => e.id));
    const created = generateEvent(body.data, localeOf(request), taken);
    addEvent(created.event);
    await delay(GENERATE_MS);
    return HttpResponse.json(created, { status: 201 });
  }),
];
