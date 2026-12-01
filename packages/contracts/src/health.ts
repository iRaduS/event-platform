import { z } from 'zod';

export const dependencyStatusSchema = z.enum(['ok', 'down']);

export const healthResponseSchema = z.object({
  db: dependencyStatusSchema,
  ml: dependencyStatusSchema,
});

export type DependencyStatus = z.infer<typeof dependencyStatusSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
