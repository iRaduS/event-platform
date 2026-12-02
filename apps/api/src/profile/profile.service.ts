import type { InteractionRequest, Profile } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ApiException } from '../errors/api.exception.js';
import { PassportEventsService } from '../passport-events/passport-events.service.js';
import { ProfileRepository, type ProfileRow } from './profile.repository.js';

function toProfile({ answers, liked, disliked, budgetEur }: ProfileRow): Profile {
  return budgetEur === null
    ? { answers, liked, disliked }
    : { answers, liked, disliked, budgetEur };
}

@Injectable()
export class ProfileService {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly passport: PassportEventsService,
  ) {}

  /** The quiz ends by saving the profile; with at least one answer it earns "universe". */
  async save(sessionId: string, profile: Profile): Promise<Profile> {
    const row = await this.profiles.upsert(sessionId, profile);
    const { energy, group, sound } = profile.answers;
    if (energy !== undefined || group !== undefined || sound.length > 0) {
      await this.passport.record(sessionId, 'universe');
    }
    return toProfile(row);
  }

  /** The session's stored profile, or an empty one before the quiz. */
  async find(sessionId: string): Promise<Profile> {
    const row = await this.profiles.find(sessionId);
    return row ? toProfile(row) : { answers: { sound: [] }, liked: [], disliked: [] };
  }

  /**
   * Like and save add the event to `liked`, skip adds it to `disliked`. Clicks are accepted but
   * not stored: the ranker learns from the simulated sessions, and nothing reads live clicks.
   */
  async recordInteraction(sessionId: string, { itemId, kind }: InteractionRequest): Promise<void> {
    if (kind === 'click') return;
    const eventId = await this.profiles.resolveEventId(itemId);
    if (eventId === undefined) throw new ApiException('not_found', `No event or post ${itemId}`);
    await this.profiles.addToList(sessionId, kind === 'skip' ? 'disliked' : 'liked', eventId);
  }
}
