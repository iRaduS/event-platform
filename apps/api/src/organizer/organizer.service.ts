import { randomBytes } from 'node:crypto';
import {
  dateSchema,
  type Locale,
  type OrganizerEventCreateRequest,
  type OrganizerEventCreateResponse,
  type Theme,
  themeFromAccent,
} from '@eps/contracts';
import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { NovaBudget } from '../budget/nova-budget.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { slugify } from '../common/slug.js';
import type { Env } from '../config/env.schema.js';
import { readDataFile } from '../data-files/read-data-file.js';
import { ApiException } from '../errors/api.exception.js';
import { LLM_PROVIDER, type LlmProvider } from '../llm/llm-provider.js';
import { MlItemsSync } from '../ml/ml-items.sync.js';
import { loadBuiltinThemes } from '../themes/seed-themes.js';
import { llmDraft } from './draft-llm.js';
import { briefTiming } from './brief-timing.js';
import { templateDraft } from './draft-template.js';
import { checkDraft } from './organizer-draft.js';
import { organizerRows, servableEvent, tierIds, toMlItem } from './organizer-rows.js';
import { OrganizerRepository } from './organizer.repository.js';
import { freeArenaSlot, type Season } from './season-slot.js';

/** Not Nova's 8 s turn: a person waits on a form here, and the template is the fallback. */
const LLM_TIMEOUT_MS = 20_000;

/**
 * Studio events are public and permanent, and every one adds a line to Nova's prompt on each turn
 * (the catalog goes in whole) and an item to ml. 50 leaves room for a demo day of organizers next to
 * the dataset's own events while keeping both bounded; seeded events do not count.
 */
const MAX_STUDIO_EVENTS = 50;

const studioFull = () =>
  new ApiException('limit_reached', `Organizer Studio holds at most ${MAX_STUDIO_EVENTS} events`);

const seasonSchema = z.object({
  venue: z.object({ season_2027: z.object({ start: dateSchema, end: dateSchema }) }),
});

/** Organizer Studio: a brief, an accent and a name become an organizer, an event and 3 tiers. */
@Injectable()
export class OrganizerService implements OnModuleInit {
  private readonly logger = new Logger(OrganizerService.name);
  private season: Season | undefined;
  private platform: Theme | undefined;

  constructor(
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider | null,
    private readonly config: ConfigService<Env, true>,
    private readonly catalog: CatalogService,
    private readonly repository: OrganizerRepository,
    private readonly mlItems: MlItemsSync,
    private readonly budget: NovaBudget,
  ) {}

  async onModuleInit(): Promise<void> {
    const dataDir = this.config.get('DATA_DIR', { infer: true });
    this.season = (await readDataFile(dataDir, 'seed_facts.json', seasonSchema)).venue.season_2027;
    this.platform = (await loadBuiltinThemes(dataDir)).platform;
  }

  /** The new event goes to ml right away, so it shows up in recommendations. */
  async create(
    request: OrganizerEventCreateRequest,
    clientIp: string | undefined,
  ): Promise<OrganizerEventCreateResponse> {
    if (!this.season || !this.platform) throw new Error('OrganizerService used before init');
    // Checked again when inserting; this early check spares a draft that could not be stored.
    if ((await this.repository.countStudioEvents()) >= MAX_STUDIO_EVENTS) throw studioFull();
    const { draft, mode } = await this.draft(request, request.locale ?? 'ro', clientIp);
    const events = (await this.catalog.list()).items;
    const slot = freeArenaSlot(this.season, events, draft.days, briefTiming(request.brief));
    const slug = slugify(request.name, 30) || 'eveniment';
    const suffix = randomBytes(2).toString('hex');
    const organizerId = `${slug}-${suffix}`;
    const eventId = `${slug}-${slot.first.slice(0, 4)}-${suffix}`;
    const theme = themeFromAccent({
      id: organizerId,
      name: request.name,
      accent: request.accent,
      voice: draft.voice,
      platform: this.platform,
    });
    const ids = tierIds(eventId, draft);
    const plan = { organizerId, eventId, name: request.name, theme, draft, slot };

    const rows = organizerRows(plan, ids);
    servableEvent(rows);
    if (!(await this.repository.insertWithinCap(rows, MAX_STUDIO_EVENTS))) throw studioFull();
    const event = await this.catalog.get(eventId);
    await this.mlItems.push(toMlItem(event, draft.groupFit));
    return {
      organizer: { id: organizerId, name: request.name, theme },
      event,
      tierRationales: draft.tiers.map((tier, i) => ({
        tierId: ids[i] ?? '',
        rationale: tier.rationale,
      })),
      mode,
    };
  }

  /** Through the LLM port when configured; the template when not, or when it fails. */
  private async draft(
    request: OrganizerEventCreateRequest,
    locale: Locale,
    clientIp: string | undefined,
  ) {
    const template = templateDraft(request, locale);
    if (!this.llm || !(await this.budget.allowStudioDraft(clientIp))) {
      return { draft: template, mode: 'demo' as const };
    }
    try {
      const signal = AbortSignal.timeout(LLM_TIMEOUT_MS);
      const generated = await llmDraft(this.llm, request, locale, signal);
      return { draft: checkDraft(generated, template), mode: 'live' as const };
    } catch (error) {
      this.logger.warn(`Draft generation failed, using the template: ${String(error)}`);
      return { draft: template, mode: 'demo' as const };
    }
  }
}
