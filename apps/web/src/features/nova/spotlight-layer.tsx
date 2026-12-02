import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { GuideAvatar } from '@/features/guide/guide-avatar';
import { useMessages } from '@/features/i18n/use-messages';
import { moneyMessages } from '@/shared/money/messages';
import { novaMessages } from './messages';
import { type Box, bubbleHalf, bubblePlacement, ringBox, sameBox } from './spotlight-geometry';
import { useSpotlightStore } from './spotlight-store';

const FADE = { duration: 0.2 } as const;
const MENTIONS_RON = /\bRON\b/;

/**
 * Nova's spotlight: the page dimmed to 70% black around a ring in the theme accent, with Nova
 * turned toward the target. It sits under the header, so the band's "Îți arăt" stays lit.
 * A tap anywhere, Esc or "Închide" ends it.
 */
export function SpotlightLayer() {
  const m = useMessages(novaMessages).spotlight;
  const money = useMessages(moneyMessages);
  const current = useSpotlightStore((s) => s.current);
  const clear = useSpotlightStore((s) => s.clear);
  const [target, setTarget] = useState<Box | null>(null);

  useEffect(() => {
    if (!current) return;
    const measure = () => {
      if (!current.element.isConnected) {
        clear();
        return;
      }
      const r = current.element.getBoundingClientRect();
      const box = { top: r.top, left: r.left, width: r.width, height: r.height };
      setTarget((prev) => (sameBox(prev, box) ? prev : box));
    };
    // Frames catch layout shifts; scroll events keep up with a smooth scroll in progress.
    let frame = requestAnimationFrame(function track() {
      measure();
      frame = requestAnimationFrame(track);
    });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') clear();
    };
    window.addEventListener('scroll', measure, { passive: true, capture: true });
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', measure, { capture: true });
      window.removeEventListener('resize', measure);
      window.removeEventListener('keydown', onKey);
    };
  }, [current, clear]);

  const { innerWidth: vw, innerHeight: vh } = window;
  const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const ring = current && target ? ringBox(target, vw, vh, headerBottom) : null;
  const bubble = ring ? bubblePlacement(ring, vw, vh) : null;
  const half = bubble ? bubbleHalf(bubble, vh) : null;

  useEffect(() => {
    useSpotlightStore.getState().setBubbleHalf(half);
  }, [half]);

  return createPortal(
    <AnimatePresence>
      {current && (
        <motion.div
          key="spotlight"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE}
          className="fixed inset-0 z-35"
        >
          <div aria-hidden="true" onClick={clear} className="absolute inset-0" />
          {ring && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute rounded-[22px] border-2 border-accent shadow-[0_0_0_9999px_rgba(0,0,0,0.7),0_0_30px_var(--accent-glow)]"
              style={ring}
            />
          )}
          {bubble && (
            <div
              role="dialog"
              aria-modal="false"
              aria-label={m.label}
              className="absolute flex items-start gap-2"
              style={{
                left: bubble.left,
                width: bubble.width,
                top: bubble.top,
                bottom: bubble.bottom,
              }}
            >
              <span className={bubble.faceLeft ? '-scale-x-100' : undefined}>
                <GuideAvatar state="pointing" size={56} visor="var(--lvl-1)" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-[18px] border border-accent bg-surface-3 px-4 py-3.5">
                <p aria-live="polite" className="text-[15px] leading-[1.45]">
                  {current.text}
                </p>
                {MENTIONS_RON.test(current.text) && (
                  <p className="-mt-2 text-xs text-fg-2">{money.demoRate}</p>
                )}
                <Button
                  autoFocus
                  variant="secondary"
                  size="sm"
                  className="self-start"
                  onClick={clear}
                >
                  {m.close}
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
