import { AnimatePresence, motion } from 'motion/react';
import { Dialog } from 'radix-ui';
import { useMessages } from '@/features/i18n/use-messages';
import { BrataraTabs } from './bratara-tabs';
import { returnFocusToBand } from './focus-band';
import { BRATARA_LAYOUT_ID, MORPH_TRANSITION } from './layout';
import { brataraMessages } from './messages';
import { useBrataraStore } from './store';

/**
 * Laptop: the band grows into a 440 px panel under the header (shared `layoutId`). It is a
 * non-modal dialog, so the page stays usable while Nova works.
 */
export function BrataraPanel() {
  const m = useMessages(brataraMessages);
  const expanded = useBrataraStore((s) => s.expanded);
  const close = useBrataraStore((s) => s.close);

  return (
    <Dialog.Root
      open={expanded}
      modal={false}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <AnimatePresence>
        {expanded && (
          <Dialog.Portal forceMount>
            <Dialog.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onCloseAutoFocus={returnFocusToBand}
            >
              <motion.div
                layoutId={BRATARA_LAYOUT_ID}
                transition={{ layout: MORPH_TRANSITION }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                style={{ borderRadius: 20 }}
                className="fixed inset-x-0 top-3.5 z-50 mx-auto flex h-[min(640px,calc(100dvh-100px))] w-[440px] flex-col overflow-hidden border border-line-strong bg-surface text-fg shadow-[0_24px_64px_-24px_var(--accent-glow)]"
              >
                <Dialog.Title className="sr-only">{m.dialogTitle}</Dialog.Title>
                <BrataraTabs viewport="laptop" />
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
