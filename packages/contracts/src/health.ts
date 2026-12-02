import { z } from 'zod';

export const dependencyStatusSchema = z.enum(['ok', 'down']);

/** `off`: no REDIS_URL, so the instance keeps its shared state in its own memory. */
export const redisStatusSchema = z.enum(['ok', 'down', 'off']);

/** Redis down leaves the api degraded, not unhealthy: everything on it has a fallback. */
export const healthResponseSchema = z.object({
  db: dependencyStatusSchema,
  ml: dependencyStatusSchema,
  redis: redisStatusSchema.optional(),
});

export type DependencyStatus = z.infer<typeof dependencyStatusSchema>;
export type RedisStatus = z.infer<typeof redisStatusSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
