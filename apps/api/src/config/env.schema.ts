import { resolve } from 'node:path';
import { z } from 'zod';

/** `.env.example` ships empty values; treat them as unset. */
const emptyAsUnset = (value: unknown) => (value === '' ? undefined : value);

const optionalString = z.preprocess(emptyAsUnset, z.string().optional());

const count = (fallback: number) =>
  z.preprocess(emptyAsUnset, z.coerce.number().int().nonnegative().default(fallback));

/**
 * Every value has a default that works inside docker compose, so a clean checkout
 * starts without a `.env`. Without a key for the chosen provider the app runs in demo mode.
 */
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1).default('postgres://eps:eps@db:5432/eps'),
  ML_URL: z.url().default('http://ml:8000'),
  /** State shared by api instances. Unset (tests, `pnpm dev`): kept in this process's memory. */
  REDIS_URL: z.preprocess(emptyAsUnset, z.url().optional()),
  /** Built web app; served only when its index.html exists (in dev, Vite serves it). */
  WEB_DIST_DIR: z.string().min(1).default(resolve('../web/dist')),
  /** Holds seed_facts.json and generated/: the seed and the platform theme read it. */
  DATA_DIR: z.string().min(1).default(resolve('../../data')),
  /**
   * Express `trust proxy`: unset means X-Forwarded-For is ignored and the socket address is the
   * client IP. Set it only behind a known proxy: a hop count (`1`) or addresses (`loopback, 10.0.0.0/8`).
   */
  TRUST_PROXY: optionalString.transform((value) =>
    value !== undefined && /^\d+$/.test(value) ? Number(value) : value,
  ),
  /**
   * `true` marks the session cookie Secure on every response and sends HSTS: set it when people
   * reach the app over HTTPS. Unset, the cookie is Secure only when the request itself is HTTPS
   * (behind a proxy, only with TRUST_PROXY), so plain http://localhost keeps its session.
   */
  COOKIE_SECURE: z.preprocess(emptyAsUnset, z.stringbool().default(false)),
  /** Signs drop tokens. Unset: a random key shared through Redis (per process without it). */
  DROP_TOKEN_SECRET: z.preprocess(emptyAsUnset, z.string().min(32).optional()),
  LLM_PROVIDER: z.preprocess(emptyAsUnset, z.enum(['anthropic', 'openai']).default('anthropic')),
  LLM_MODEL: optionalString,
  LLM_BASE_URL: z.preprocess(emptyAsUnset, z.url().optional()),
  /**
   * `openai` only: sent as `reasoning_effort`. Some reasoning models accept function tools on Chat
   * Completions only with `none`. Unset: the parameter is left out, as compatible endpoints expect.
   */
  LLM_REASONING_EFFORT: z.preprocess(
    emptyAsUnset,
    z.enum(['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']).optional(),
  ),
  ANTHROPIC_API_KEY: optionalString,
  OPENAI_API_KEY: optionalString,
  ELEVENLABS_API_KEY: optionalString,
  ELEVENLABS_VOICE_ID: optionalString,
  ELEVENLABS_MODEL: optionalString,
  /** Nova's spend budget: past any of these, Nova runs the script and the voice falls back. */
  NOVA_IP_TURNS_PER_MINUTE: count(30),
  NOVA_DAILY_TURNS: count(300),
  NOVA_DAILY_VOICE_CLIPS: count(100),
  TURNSTILE_SECRET: optionalString,
  /** Locks Organizer Studio on a public deployment. Unset: Studio is open, as a local run needs. */
  ORGANIZER_KEY: z.preprocess(emptyAsUnset, z.string().min(16).optional()),
});

export type Env = z.infer<typeof envSchema>;
