import type { GroupFit } from '../database/schema/index.js';

/** ml's POST /items body: an event created at runtime, ranked without retraining. */
export interface MlItem {
  id: string;
  name: string;
  description: string;
  /** 1 to 20 lowercase slugs. */
  tags: string[];
  energy: number;
  groupFit: GroupFit;
  /** The cheapest tier, fee included. */
  priceTotalCents: number;
  /** ISO 8601 with offset. */
  start: string;
  end: string;
}
