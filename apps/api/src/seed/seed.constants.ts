import type { BuiltinThemeId } from '@eps/contracts';

/** The two organizers of the dataset; each takes its theme from seed_facts.json → themes. */
export const SEED_ORGANIZER_IDS = ['nibiru', 'beach-please'] as const satisfies readonly Exclude<
  BuiltinThemeId,
  'platform'
>[];

/**
 * Tiers sold as drops (a token is required to hold them). A demo tier of 100 tickets outside
 * the demo's main path, so the drop test can reset it without touching anything a viewer sees.
 */
export const DROP_TIER_IDS: readonly string[] = ['nebula-x-2027-ultra-vip'];

/** Names the advisory lock that serializes concurrent seeds; any shared constant works. */
export const SEED_LOCK_ID = 7_201_028;
