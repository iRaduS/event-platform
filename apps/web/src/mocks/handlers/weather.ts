import { apiRoutes, weatherQuerySchema } from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { MOCK_EVENTS } from '../fixtures/catalog';
import { recordStamp } from '../session';
import { typicalWeather } from '../weather/plan';
import { apiError, localeOf } from './http';

export const weatherHandlers = [
  http.get(apiRoutes.getWeather.path, ({ request }) => {
    const query = weatherQuerySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!query.success) return apiError('validation_failed', query.error.message);
    const event = MOCK_EVENTS.find((e) => e.id === query.data.eventId);
    if (!event) return apiError('not_found', 'Event not found');
    recordStamp('flight_plan');
    return HttpResponse.json(typicalWeather(event, localeOf(request)));
  }),
];
