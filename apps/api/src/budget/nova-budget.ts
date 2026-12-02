import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { SharedStore } from '../shared-state/shared-store.js';

const MINUTE_MS = 60_000;
/** A day's counter is named by its UTC date; the TTL only clears it away afterwards. */
const DAY_COUNTER_TTL_MS = 26 * 60 * MINUTE_MS;
/** Sessions are free to mint, so without a share per address one visitor could spend a day's budget. */
const ADDRESS_DAILY_SHARE = 1 / 3;

type DailyBudget = 'turns' | 'voice';

const address = (clientIp: string | undefined) => clientIp ?? 'unknown';

/**
 * What Nova may spend on paid services. Sessions are free to make, so the per-session route
 * limit caps nothing; these do: live turns per client IP a minute, a share of each daily budget
 * per client IP, and live turns and voice clips per UTC day for the whole platform. Each check
 * spends one unit, from the address's counters first, so an address over its share never drains
 * the platform's. Over a budget the caller takes its free path (the script, speechSynthesis, the
 * Studio template), and so does it when the store errs: the budget fails closed, because the
 * free path costs nothing.
 */
@Injectable()
export class NovaBudget {
  private readonly logger = new Logger(NovaBudget.name);
  private readonly perIpPerMinute: number;
  private readonly daily: Record<DailyBudget, number>;
  private readonly perIpDaily: Record<DailyBudget, number>;
  /** The UTC day each daily budget was last reported spent, so the log says it once a day. */
  private readonly reported = new Map<DailyBudget, string>();

  constructor(
    private readonly store: SharedStore,
    config: ConfigService<Env, true>,
  ) {
    this.perIpPerMinute = config.get('NOVA_IP_TURNS_PER_MINUTE', { infer: true });
    this.daily = {
      turns: config.get('NOVA_DAILY_TURNS', { infer: true }),
      voice: config.get('NOVA_DAILY_VOICE_CLIPS', { infer: true }),
    };
    // At least one, so a budget smaller than three still serves someone.
    const share = (budget: number) => Math.max(1, Math.floor(budget * ADDRESS_DAILY_SHARE));
    this.perIpDaily = { turns: share(this.daily.turns), voice: share(this.daily.voice) };
  }

  /** A live Nova turn asked from this address. */
  allowNovaTurn(clientIp: string | undefined): Promise<boolean> {
    return this.closedOnError(async () => {
      const { count } = await this.store.increment(`budget:ip:${address(clientIp)}`, MINUTE_MS);
      return count <= this.perIpPerMinute && (await this.spend('turns', clientIp));
    });
  }

  /** An Organizer Studio draft through the LLM: a turn from the same daily budgets. */
  allowStudioDraft(clientIp: string | undefined): Promise<boolean> {
    return this.closedOnError(() => this.spend('turns', clientIp));
  }

  /** A clip synthesized by ElevenLabs; replaying a cached clip is free and never asks. */
  allowVoiceClip(clientIp: string | undefined): Promise<boolean> {
    return this.closedOnError(() => this.spend('voice', clientIp));
  }

  private async spend(budget: DailyBudget, clientIp: string | undefined): Promise<boolean> {
    const day = new Date().toISOString().slice(0, 10);
    const ownKey = `budget:${budget}:${day}:ip:${address(clientIp)}`;
    const own = await this.store.increment(ownKey, DAY_COUNTER_TTL_MS);
    if (own.count > this.perIpDaily[budget]) return false;
    const { count } = await this.store.increment(`budget:${budget}:${day}`, DAY_COUNTER_TTL_MS);
    const allowed = count <= this.daily[budget];
    if (!allowed && this.reported.get(budget) !== day) {
      this.reported.set(budget, day);
      this.logger.warn(`Nova's daily ${budget} budget (${this.daily[budget]}) is spent for ${day}`);
    }
    return allowed;
  }

  private async closedOnError(check: () => Promise<boolean>): Promise<boolean> {
    try {
      return await check();
    } catch {
      return false;
    }
  }
}
