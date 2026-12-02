import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { idSchema, localeSchema, uiToolCallSchema } from '@eps/contracts';
import { z } from 'zod';

/** Copy in both languages; `{name}` placeholders are filled from the catalog at run time. */
const copySchema = z.record(localeSchema, z.string().min(1));

/** A script event plays only when every condition it names holds for this turn. */
const whenSchema = z.array(z.string().min(1)).optional();

const uiToolNameSchema = z.enum(uiToolCallSchema.options.map((option) => option.shape.tool.value));

const scriptEventSchema = z.discriminatedUnion('type', [
  /** Played as `running`, a pause, then `done`. */
  z.object({ type: z.literal('step'), id: z.string().min(1), label: copySchema, when: whenSchema }),
  z.object({
    type: z.literal('ui'),
    tool: uiToolNameSchema,
    /** String values are templates; `text` may be copy. Numbers stay numbers after filling. */
    args: z.record(z.string(), z.union([z.string(), copySchema])),
    when: whenSchema,
  }),
  z.object({ type: z.literal('text'), text: copySchema, when: whenSchema }),
]);

export const demoScriptSchema = z.object({
  /** The event (and tier) the script is about unless the message or the page names another. */
  eventId: idSchema,
  tierId: idSchema.optional(),
  /** Reusable copy for lists the facts builder assembles, e.g. one line per tier. */
  fragments: z.record(z.string(), copySchema).default({}),
  events: z.array(scriptEventSchema).min(1),
});

export type DemoScript = z.infer<typeof demoScriptSchema>;
export type DemoScriptEvent = DemoScript['events'][number];
export type Copy = z.infer<typeof copySchema>;

export const DEMO_SCRIPT_IDS = ['group_budget', 'price_for_four', 'weather', 'recommend'] as const;

export type DemoScriptId = (typeof DEMO_SCRIPT_IDS)[number];

/** Next to this file in src/ and, through nest-cli assets, in dist/. */
const SCRIPTS_DIR = join(import.meta.dirname, '..', 'scripts');

export async function loadDemoScripts(): Promise<Record<DemoScriptId, DemoScript>> {
  const entries = await Promise.all(
    DEMO_SCRIPT_IDS.map(async (id) => {
      const raw: unknown = JSON.parse(await readFile(join(SCRIPTS_DIR, `${id}.json`), 'utf8'));
      return [id, demoScriptSchema.parse(raw)] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<DemoScriptId, DemoScript>;
}
