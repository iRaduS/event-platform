import { apiRoutes } from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { eventsWithStock } from '../commerce/inventory';
import { passport } from '../session';
import { apiError } from './http';

export const catalogHandlers = [
  http.get(apiRoutes.listEvents.path, () => HttpResponse.json({ items: eventsWithStock() })),
  http.get(apiRoutes.getEvent.path, ({ params }) => {
    const event = eventsWithStock().find((e) => e.id === params.id);
    return event ? HttpResponse.json(event) : apiError('not_found', 'Event not found');
  }),
  http.get(apiRoutes.getPassport.path, () => HttpResponse.json(passport())),
];
