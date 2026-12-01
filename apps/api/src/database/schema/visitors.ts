import { type QuizAnswers, STAMP_IDS } from '@eps/contracts';
import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sqlStringList } from './sql-literals.js';

/** One row per anonymous session (the `eps_sid` cookie). */
export const profiles = pgTable('profiles', {
  sessionId: uuid('session_id').primaryKey(),
  answers: jsonb().$type<QuizAnswers>().notNull(),
  liked: text().array().notNull(),
  disliked: text().array().notNull(),
  budgetEur: integer('budget_eur'),
});

export const passportEvents = pgTable(
  'passport_events',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    sessionId: uuid('session_id').notNull(),
    kind: text({ enum: STAMP_IDS }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Each stamp is earned once; it also serves "this session's stamps".
    uniqueIndex('passport_events_session_kind_key').on(t.sessionId, t.kind),
    check('passport_events_kind_check', sql`${t.kind} in (${sqlStringList(STAMP_IDS)})`),
  ],
);
