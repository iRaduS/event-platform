import { z } from 'zod';
import { uuidSchema } from './common.js';
import { eventSchema } from './catalog.js';
import { themeSchema } from './theme.js';

export const ticketEventSummarySchema = eventSchema.pick({
  id: true,
  name: true,
  brand: true,
  kind: true,
  zone: true,
  startsAt: true,
  endsAt: true,
});

/** The live ticket, rendered in its event's theme. */
export const ticketSchema = z.object({
  id: uuidSchema,
  orderId: uuidSchema,
  holderName: z.string(),
  tierName: z.string(),
  qrToken: z.string().min(16),
  event: ticketEventSummarySchema,
  theme: themeSchema,
});

export const ticketParamsSchema = z.object({ id: uuidSchema });

export type TicketEventSummary = z.infer<typeof ticketEventSummarySchema>;
export type Ticket = z.infer<typeof ticketSchema>;
export type TicketParams = z.infer<typeof ticketParamsSchema>;
