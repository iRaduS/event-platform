import { normalizeText } from './normalize-text.js';

/** `Rock pe Plajă!` → `rock-pe-plaja`; empty when nothing usable is left. */
export function slugify(text: string, maxLength = 40): string {
  return normalizeText(text).replaceAll(' ', '-').slice(0, maxLength).replace(/-+$/, '');
}
