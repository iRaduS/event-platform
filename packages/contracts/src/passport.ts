import { z } from 'zod';
import { dateTimeSchema } from './common.js';

/** In passport order; the UI names them (Aterizare, Universul tău, Plan de zbor, Echipaj, Îmbarcare). */
export const STAMP_IDS = ['landing', 'universe', 'flight_plan', 'crew', 'boarding'] as const;

export const stampIdSchema = z.enum(STAMP_IDS);

export const passportStampSchema = z.object({
  id: stampIdSchema,
  /** Null until earned. */
  earnedAt: dateTimeSchema.nullable(),
});

/** 1 Curios, 2 Explorator, 3 Pilot, 4 Comandant. */
export const passportLevelSchema = z.int().min(1).max(4);

/** Computed on the server from passport events. */
export const passportResponseSchema = z.object({
  stamps: z.array(passportStampSchema).length(STAMP_IDS.length),
  level: passportLevelSchema,
});

export type StampId = z.infer<typeof stampIdSchema>;
export type PassportStamp = z.infer<typeof passportStampSchema>;
export type PassportLevel = z.infer<typeof passportLevelSchema>;
export type PassportResponse = z.infer<typeof passportResponseSchema>;
