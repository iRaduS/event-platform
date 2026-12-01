import { z } from 'zod';
import { generationModeSchema, idSchema, localeSchema } from './common.js';
import { uiToolCallSchema } from './agent-tools.js';

export const agentHistoryItemSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().max(2000),
});

export const agentContextSchema = z.object({
  /** Current client route, e.g. `/universe` or `/e/galaxia-2027`. */
  route: z.string().min(1).max(200),
  eventId: idSchema.optional(),
  cartCount: z.int().min(0).max(100).optional(),
});

export const agentStreamRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  locale: localeSchema,
  context: agentContextSchema,
  history: z.array(agentHistoryItemSchema).max(20).optional(),
});

export const agentStepStatusSchema = z.enum(['running', 'done', 'error']);

export const agentStepDataSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  status: agentStepStatusSchema,
});

export const agentTextDataSchema = z.object({ delta: z.string() });

/** `mode: 'demo'` marks a scripted answer, which the UI labels. */
export const agentDoneDataSchema = z.object({ mode: generationModeSchema.optional() });

/**
 * One SSE message: `type` is the `event:` line, `data` the JSON `data:` line.
 * The field names match Nest's MessageEvent and the browser's MessageEvent.
 */
export const agentStreamEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('step'), data: agentStepDataSchema }),
  z.object({ type: z.literal('ui'), data: uiToolCallSchema }),
  z.object({ type: z.literal('text'), data: agentTextDataSchema }),
  z.object({ type: z.literal('done'), data: agentDoneDataSchema }),
]);

export type AgentHistoryItem = z.infer<typeof agentHistoryItemSchema>;
export type AgentContext = z.infer<typeof agentContextSchema>;
export type AgentStreamRequest = z.infer<typeof agentStreamRequestSchema>;
export type AgentStepStatus = z.infer<typeof agentStepStatusSchema>;
export type AgentStepData = z.infer<typeof agentStepDataSchema>;
export type AgentTextData = z.infer<typeof agentTextDataSchema>;
export type AgentDoneData = z.infer<typeof agentDoneDataSchema>;
export type AgentStreamEvent = z.infer<typeof agentStreamEventSchema>;
export type AgentStreamEventType = AgentStreamEvent['type'];
