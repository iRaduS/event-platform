import { z } from 'zod';
import { idSchema } from './common.js';

/** Answer codes come from `vocabulary` in the seed; the UI translates them. */
export const energyAnswerSchema = z.enum(['chill', 'dans', 'mosh']);

export const groupAnswerSchema = z.enum(['solo', 'cuplu', 'prieteni', 'familie']);

export const soundAnswerSchema = z.enum([
  'hip-hop',
  'latino',
  'electronic',
  'rock',
  'k-pop',
  'anii-90',
]);

/** Every quiz screen can be skipped, so every answer is optional. */
export const quizAnswersSchema = z.object({
  energy: energyAnswerSchema.optional(),
  group: groupAnswerSchema.optional(),
  sound: z.array(soundAnswerSchema).max(soundAnswerSchema.options.length),
});

/** Longest liked or disliked list a profile keeps. */
export const PROFILE_LIST_MAX = 100;

export const profileSchema = z.object({
  answers: quizAnswersSchema,
  /** Whole euros per person, as in the seed personas. */
  budgetEur: z.int().min(0).max(10_000).optional(),
  /** Liked and disliked event ids. */
  liked: z.array(idSchema).max(PROFILE_LIST_MAX),
  disliked: z.array(idSchema).max(PROFILE_LIST_MAX),
});

/** POST /profile stores the profile for the session and answers with what it stored. */
export const profileRequestSchema = profileSchema;
export const profileResponseSchema = profileSchema;

export type EnergyAnswer = z.infer<typeof energyAnswerSchema>;
export type GroupAnswer = z.infer<typeof groupAnswerSchema>;
export type SoundAnswer = z.infer<typeof soundAnswerSchema>;
export type QuizAnswers = z.infer<typeof quizAnswersSchema>;
export type Profile = z.infer<typeof profileSchema>;
