import type { HoldStatus } from '../database/schema/index.js';
import { ApiException } from '../errors/api.exception.js';

/** An owned hold as the database sees it now. */
export interface HoldState {
  status: HoldStatus;
  /** Past `expires_at`, even if the sweep has not run yet. */
  expired: boolean;
  extended: boolean;
}

export const isUsable = (hold: HoldState): boolean => hold.status === 'active' && !hold.expired;

/**
 * Why a hold cannot be used, as the contract's error. Someone else's hold is simply not found,
 * so a hold id never reveals whether it exists.
 */
export function unusableHold(hold: HoldState | undefined): ApiException {
  if (hold === undefined) return new ApiException('not_found', 'No such hold in this session');
  if (hold.status === 'converted') {
    return new ApiException('already_used', 'This hold is already an order');
  }
  return new ApiException('hold_expired', 'This hold has expired or was released');
}
