import type { Profile } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import { unionAll } from 'drizzle-orm/pg-core';
import type { Database } from '../database/database.types.js';
import { excludedSet } from '../database/excluded-set.js';
import { events, posts, profiles } from '../database/schema/index.js';
import { withNewest, without } from './profile-lists.sql.js';

export type ProfileRow = typeof profiles.$inferSelect;

@Injectable()
export class ProfileRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async upsert(sessionId: string, profile: Profile): Promise<ProfileRow> {
    const values = { sessionId, ...profile, budgetEur: profile.budgetEur ?? null };
    const [row] = await this.db
      .insert(profiles)
      .values(values)
      .onConflictDoUpdate({
        target: profiles.sessionId,
        set: excludedSet(profiles, ['answers', 'liked', 'disliked', 'budgetEur']),
      })
      .returning();
    if (!row) throw new Error('Profile upsert returned no row');
    return row;
  }

  async find(sessionId: string): Promise<ProfileRow | undefined> {
    const [row] = await this.db.select().from(profiles).where(eq(profiles.sessionId, sessionId));
    return row;
  }

  /** Adds `eventId` to one list and removes it from the other, in one statement. */
  async addToList(sessionId: string, list: 'liked' | 'disliked', eventId: string): Promise<void> {
    const other = list === 'liked' ? 'disliked' : 'liked';
    await this.db
      .insert(profiles)
      .values({ sessionId, answers: { sound: [] }, liked: [], disliked: [], [list]: [eventId] })
      .onConflictDoUpdate({
        target: profiles.sessionId,
        set: {
          [list]: withNewest(profiles[list], eventId),
          [other]: without(profiles[other], eventId),
        },
      });
  }

  /** An event id, or the event of a vibe-swipe post; undefined for anything else. */
  async resolveEventId(itemId: string): Promise<string | undefined> {
    const [match] = await unionAll(
      this.db.select({ eventId: events.id }).from(events).where(eq(events.id, itemId)),
      this.db.select({ eventId: posts.eventId }).from(posts).where(eq(posts.id, itemId)),
    ).limit(1);
    return match?.eventId;
  }
}
