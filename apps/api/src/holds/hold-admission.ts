import type { HoldCreateRequest } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { DropTokenSigner } from '../drops/drop-token.signer.js';
import { ApiException } from '../errors/api.exception.js';
import { TurnstileVerifier } from './turnstile.verifier.js';

export interface HoldAttempt {
  sessionId: string;
  clientIp: string | undefined;
  tier: { id: string; drop: boolean };
  request: HoldCreateRequest;
}

/**
 * Bot checks before any ticket moves: the honeypot, the drop token on drop tiers, Turnstile
 * when configured. One vague answer for all of them, so a bot learns nothing from it.
 */
@Injectable()
export class HoldAdmission {
  constructor(
    private readonly dropTokens: DropTokenSigner,
    private readonly turnstile: TurnstileVerifier,
  ) {}

  async admit({ sessionId, clientIp, tier, request }: HoldAttempt): Promise<void> {
    const admitted =
      !request.website &&
      (!tier.drop || (await this.dropTokens.verify(request.dropToken, sessionId, tier.id))) &&
      (await this.turnstile.verify(request.turnstileToken, clientIp));
    if (!admitted) throw new ApiException('forbidden', 'This request was blocked');
  }
}
