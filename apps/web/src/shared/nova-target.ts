import { AGENT_TARGET_ATTRIBUTE } from '@eps/contracts';

/** Props that let Nova's `spotlight(targetId)` find an element: `{...novaTarget('tiers')}`. */
export function novaTarget(targetId: string) {
  return { [AGENT_TARGET_ATTRIBUTE]: targetId };
}

export function findNovaTarget(targetId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[${AGENT_TARGET_ATTRIBUTE}="${CSS.escape(targetId)}"]`,
  );
}
