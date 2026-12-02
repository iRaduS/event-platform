import type { ZodType } from 'zod';
import { agentSpeechRequestSchema } from './agent-speech.js';
import { agentStreamEventSchema, agentStreamRequestSchema } from './agent-stream.js';
import { eventListResponseSchema, eventParamsSchema, eventSchema } from './catalog.js';
import {
  dropStatsResponseSchema,
  dropTokenParamsSchema,
  dropTokenResponseSchema,
} from './drops.js';
import { healthResponseSchema } from './health.js';
import { holdCreateRequestSchema, holdParamsSchema, holdSchema } from './holds.js';
import { interactionRequestSchema } from './interactions.js';
import { orderCreateRequestSchema, orderHeadersSchema, orderResponseSchema } from './orders.js';
import {
  organizerEventCreateRequestSchema,
  organizerEventCreateResponseSchema,
  organizerHeadersSchema,
} from './organizer.js';
import { passportResponseSchema } from './passport.js';
import { profileRequestSchema, profileResponseSchema } from './profile.js';
import { recoRequestSchema, recoResponseSchema } from './reco.js';
import { ticketParamsSchema, ticketSchema } from './tickets.js';
import { weatherQuerySchema, weatherResponseSchema } from './weather.js';

export const API_PREFIX = '/api';

export interface RouteContract {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  /** Success status. Errors answer with `apiErrorSchema`. */
  status: 200 | 201 | 204;
  params?: ZodType;
  query?: ZodType;
  headers?: ZodType;
  body?: ZodType;
  /** JSON body of the success response; absent for 204 and streams. */
  response?: ZodType;
  /** Server-Sent Events: the schema of each message. */
  events?: ZodType;
  /** Audio stream (`AGENT_SPEECH_CONTENT_TYPE`), or 204 when unavailable. */
  audio?: true;
}

/** Every REST route of the API, with full paths. */
export const apiRoutes = {
  health: { method: 'GET', path: '/api/health', status: 200, response: healthResponseSchema },
  listEvents: {
    method: 'GET',
    path: '/api/events',
    status: 200,
    response: eventListResponseSchema,
  },
  getEvent: {
    method: 'GET',
    path: '/api/events/:id',
    status: 200,
    params: eventParamsSchema,
    response: eventSchema,
  },
  saveProfile: {
    method: 'POST',
    path: '/api/profile',
    status: 200,
    body: profileRequestSchema,
    response: profileResponseSchema,
  },
  recordInteraction: {
    method: 'POST',
    path: '/api/interactions',
    status: 204,
    body: interactionRequestSchema,
  },
  recommend: {
    method: 'POST',
    path: '/api/reco',
    status: 200,
    body: recoRequestSchema,
    response: recoResponseSchema,
  },
  agentStream: {
    method: 'POST',
    path: '/api/agent/stream',
    status: 200,
    body: agentStreamRequestSchema,
    events: agentStreamEventSchema,
  },
  agentSpeech: {
    method: 'POST',
    path: '/api/agent/speech',
    status: 200,
    body: agentSpeechRequestSchema,
    audio: true,
  },
  getWeather: {
    method: 'GET',
    path: '/api/weather',
    status: 200,
    query: weatherQuerySchema,
    response: weatherResponseSchema,
  },
  createHold: {
    method: 'POST',
    path: '/api/holds',
    status: 201,
    body: holdCreateRequestSchema,
    response: holdSchema,
  },
  extendHold: {
    method: 'POST',
    path: '/api/holds/:id/extend',
    status: 200,
    params: holdParamsSchema,
    response: holdSchema,
  },
  releaseHold: { method: 'DELETE', path: '/api/holds/:id', status: 204, params: holdParamsSchema },
  createOrder: {
    method: 'POST',
    path: '/api/orders',
    status: 201,
    headers: orderHeadersSchema,
    body: orderCreateRequestSchema,
    response: orderResponseSchema,
  },
  getTicket: {
    method: 'GET',
    path: '/api/tickets/:id',
    status: 200,
    params: ticketParamsSchema,
    response: ticketSchema,
  },
  getPassport: {
    method: 'GET',
    path: '/api/passport',
    status: 200,
    response: passportResponseSchema,
  },
  createOrganizerEvent: {
    method: 'POST',
    path: '/api/organizer/events',
    status: 201,
    headers: organizerHeadersSchema,
    body: organizerEventCreateRequestSchema,
    response: organizerEventCreateResponseSchema,
  },
  getDropStats: {
    method: 'GET',
    path: '/api/drops/stats',
    status: 200,
    response: dropStatsResponseSchema,
  },
  issueDropToken: {
    method: 'POST',
    path: '/api/drops/:tierId/token',
    status: 200,
    params: dropTokenParamsSchema,
    response: dropTokenResponseSchema,
  },
} as const satisfies Record<string, RouteContract>;

export type ApiRouteName = keyof typeof apiRoutes;
