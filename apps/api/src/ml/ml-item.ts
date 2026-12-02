import { z } from 'zod';
import type { GroupFit } from '../database/schema/index.js';

/** ml's tag rule (`Tag` in services/ml/reco/schemas.py): a lowercase slug, 40 characters at most. */
export const mlTagSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]*$/)
  .max(40);

/** ml takes 1 to 20 tags per item. */
export const ML_MAX_TAGS = 20;

/** ml's POST /items body: an event created at runtime, ranked without retraining. */
export interface MlItem {
  id: string;
  name: string;
  description: string;
  /** 1 to ML_MAX_TAGS, each matching mlTagSchema. */
  tags: string[];
  energy: number;
  groupFit: GroupFit;
  /** The cheapest tier, fee included. */
  priceTotalCents: number;
  /** ISO 8601 with offset. */
  start: string;
  end: string;
}
