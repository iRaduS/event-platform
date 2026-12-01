import { motion } from 'motion/react';

const WEAVE =
  'repeating-linear-gradient(45deg, var(--weave) 0 2px, transparent 2px 5px), ' +
  'repeating-linear-gradient(-45deg, var(--weave) 0 1px, transparent 1px 6px), var(--surface)';

/** The woven band: hatched fabric, a stitched seam and the level stripe along the bottom. */
export function BandWeave({ stripe }: { stripe: string }) {
  return (
    <motion.div
      layout
      aria-hidden="true"
      className="absolute inset-y-1 right-3 left-0 overflow-hidden border border-line shadow-[0_0_24px_-6px_var(--accent-glow)]"
      style={{ background: WEAVE, borderRadius: 12 }}
    >
      <div className="absolute inset-x-2.5 top-[3px] border-t border-dashed border-line" />
      <div
        className="absolute inset-x-2.5 bottom-[3px] h-[3px] rounded-[2px] transition-colors duration-500"
        style={{ background: stripe }}
      />
    </motion.div>
  );
}
