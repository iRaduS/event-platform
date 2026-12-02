import { prefersCalmMotion } from '@/features/a11y/calm-motion';

/** Smooth scroll, unless the visitor asked for reduced motion or turned on "Mod accesibil". */
export function scrollIntoViewGently(element: Element, block: ScrollLogicalPosition = 'start') {
  element.scrollIntoView({ behavior: prefersCalmMotion() ? 'auto' : 'smooth', block });
}
