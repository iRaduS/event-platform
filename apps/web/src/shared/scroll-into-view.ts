/** Smooth scroll, unless the visitor asked for reduced motion. */
export function scrollIntoViewGently(element: Element, block: ScrollLogicalPosition = 'start') {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block });
}
