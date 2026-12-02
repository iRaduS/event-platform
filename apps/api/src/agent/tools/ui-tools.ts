import {
  agentTargetIdSchema,
  type UiToolCall,
  uiToolCallSchema,
  type UiToolName,
} from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { CatalogService } from '../../catalog/catalog.service.js';

export type UiCheck = { call: UiToolCall } | { error: string };

interface CatalogIds {
  events: Set<string>;
  tiers: Set<string>;
}

/** Validates what the model asks the client to do, down to ids that exist in the catalog. */
@Injectable()
export class AgentUiTools {
  constructor(private readonly catalog: CatalogService) {}

  async check(tool: UiToolName, args: unknown): Promise<UiCheck> {
    const parsed = uiToolCallSchema.safeParse({ tool, args });
    if (!parsed.success) return { error: z.prettifyError(parsed.error) };
    const problem = this.unknownReference(parsed.data, await this.ids());
    return problem === undefined ? { call: parsed.data } : { error: problem };
  }

  /** What the model reads back: the action is on screen, nothing more. */
  resultFor(call: UiToolCall): string {
    return call.tool === 'add_to_cart'
      ? 'Added to the cart. The person pays with their own click; payment is simulated.'
      : 'Shown to the user.';
  }

  private unknownReference(call: UiToolCall, ids: CatalogIds): string | undefined {
    const eventMissing = (id: string) => (ids.events.has(id) ? undefined : `No event ${id}`);
    const tierMissing = (id: string) => (ids.tiers.has(id) ? undefined : `No tier ${id}`);
    switch (call.tool) {
      case 'spotlight': {
        const { targetId } = call.args;
        if (!agentTargetIdSchema.safeParse(targetId).success) return `Unknown target ${targetId}`;
        const [family, id = ''] = targetId.split(':');
        if (family === 'event-card') return eventMissing(id);
        if (family === 'tier') return tierMissing(id);
        return undefined;
      }
      case 'scroll_to':
        return undefined;
      case 'open_event':
      case 'show_weather_plan':
        return eventMissing(call.args.eventId);
      case 'add_to_cart':
        return tierMissing(call.args.tierId);
    }
  }

  private async ids(): Promise<CatalogIds> {
    const { items } = await this.catalog.list();
    return {
      events: new Set(items.map((event) => event.id)),
      tiers: new Set(items.flatMap((event) => event.tiers.map((tier) => tier.id))),
    };
  }
}
