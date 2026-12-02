import { useA11yStore } from './a11y-store';

/** For imperative motion (smooth scrolling): the OS setting or "Mod accesibil". */
export function prefersCalmMotion(): boolean {
  return (
    useA11yStore.getState().enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
