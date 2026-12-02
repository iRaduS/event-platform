import { z } from 'zod';
import { agentSectionIdSchema, agentTargetIdSchema } from './agent-targets.js';
import { idSchema } from './common.js';
import { HOLD_MAX_QTY } from './holds.js';

/** A spotlight caption sits next to its target, so it stays short. */
const SPOTLIGHT_TEXT_MAX = 140;

/**
 * UI tools Nova asks the client to run. There is deliberately no payment tool:
 * paying always takes a human click.
 */
export const spotlightCallSchema = z.object({
  tool: z.literal('spotlight'),
  args: z.object({
    targetId: agentTargetIdSchema,
    text: z.string().min(1).max(SPOTLIGHT_TEXT_MAX),
  }),
});

export const scrollToCallSchema = z.object({
  tool: z.literal('scroll_to'),
  args: z.object({ sectionId: agentSectionIdSchema }),
});

export const openEventCallSchema = z.object({
  tool: z.literal('open_event'),
  args: z.object({ eventId: idSchema }),
});

export const addToCartCallSchema = z.object({
  tool: z.literal('add_to_cart'),
  args: z.object({ tierId: idSchema, qty: z.int().min(1).max(HOLD_MAX_QTY) }),
});

export const showWeatherPlanCallSchema = z.object({
  tool: z.literal('show_weather_plan'),
  args: z.object({ eventId: idSchema }),
});

export const uiToolCallSchema = z.discriminatedUnion('tool', [
  spotlightCallSchema,
  scrollToCallSchema,
  openEventCallSchema,
  addToCartCallSchema,
  showWeatherPlanCallSchema,
]);

export type UiToolCall = z.infer<typeof uiToolCallSchema>;
export type UiToolName = UiToolCall['tool'];
export type UiToolArgs<T extends UiToolName> = Extract<UiToolCall, { tool: T }>['args'];
