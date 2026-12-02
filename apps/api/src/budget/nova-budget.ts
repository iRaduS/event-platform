import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { SharedStore } from '../shared-state/shared-store.js';

const MINUTE_MS = 60_000;
/** A day's counter is named by its UTC date; the TTL only clears it away afterwards. */
const DAY_COUNTER_TTL_MS = 26 * 60 * MINUTE_MS;

type DailyBudget = 'turns' | 'voice';

/**
 * What Nova may spend on paid services. Sessions are free to make, so the per-session route
 * limit caps nothing; these do: live turns per client IP a minute, and live turns and voice
 * clips per UTC day for the whole platform. Each check spends one unit. Over a budget the
 * caller takes its free path (the script, speechSynthesis, the Studio template), and so does
 * it when the store errs: the budget fails closed, because the free path costs nothing.
 */
@Injectable()
export class NovaBudget {
  private readonly logger = new Logger(NovaBudget.name);
  private readonly perIpPerMinute: number;
  private readonly daily: Record<DailyBudget, number>;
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
  }

  /** A live Nova turn asked from this address. */
  allowNovaTurn(clientIp: string | undefined): Promise<boolean> {
    return this.closedOnError(async () => {
      const key = `budget:ip:${clientIp ?? 'unknown'}`;
      const { count } = await this.store.increment(key, MINUTE_MS);
      return count <= this.perIpPerMinute && (await this.spend('turns'));
    });
  }

  /** An Organizer Studio draft through the LLM: a turn from the same daily budget. */
  allowStudioDraft(): Promise<boolean> {
    return this.closedOnError(() => this.spend('turns'));
  }

  /** A clip synthesized by ElevenLabs; replaying a cached clip is free and never asks. */
  allowVoiceClip(): Promise<boolean> {
    return this.closedOnError(() => this.spend('voice'));
  }

  private async spend(budget: DailyBudget): Promise<boolean> {
    const day = new Date().toISOString().slice(0, 10);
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
