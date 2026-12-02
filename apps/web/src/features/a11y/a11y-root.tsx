import { MotionConfig } from 'motion/react';
import { type ReactNode, useInsertionEffect } from 'react';
import { useA11yStore } from './a11y-store';

/**
 * Mirrors "Mod accesibil" on `<html data-a11y>` (stronger tokens, no CSS motion) and puts Motion
 * in reduced mode with it, so the Brățara fades instead of morphing, as with the OS setting.
 */
export function A11yRoot({ children }: { children: ReactNode }) {
  const enabled = useA11yStore((s) => s.enabled);

  useInsertionEffect(() => {
    document.documentElement.dataset.a11y = enabled ? 'on' : 'off';
  }, [enabled]);

  return <MotionConfig reducedMotion={enabled ? 'always' : 'user'}>{children}</MotionConfig>;
}
