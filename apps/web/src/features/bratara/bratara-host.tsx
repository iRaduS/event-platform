import { useEffect } from 'react';
import { useSpokenAnnouncements } from '@/features/a11y/use-spoken-announcements';
import { useMessages } from '@/features/i18n/use-messages';
import { passportMessages } from '@/features/passport/messages';
import { earnedCount, usePassport } from '@/features/passport/use-passport';
import { useActiveTheme } from '@/features/theme/active-theme';
import { ticketMessages } from '@/features/ticket/messages';
import { useLatestPurchase } from '@/features/ticket/purchase-store';
import { useMediaQuery } from '@/shared/use-media-query';
import { BrataraBand } from './bratara-band';
import { BrataraPanel } from './bratara-panel';
import { BrataraSheet } from './bratara-sheet';
import { BRATARA_LAYOUT_ID, BRATARA_OPEN_ID, LAPTOP_QUERY } from './layout';
import { brataraMessages } from './messages';
import { type BrataraMode, selectCurrentActivity, useBrataraStore } from './store';
import { useBandContent } from './use-band-content';
import { useBrataraHotkey, useDismissAfterVisible } from './use-bratara-effects';
import { usePassportRewards } from './use-passport-rewards';

/** The live Brățara: connects the band and its expanded view to the store and the passport. */
export function BrataraHost({ mode }: { mode: BrataraMode }) {
  const m = useMessages(brataraMessages);
  const p = useMessages(passportMessages);
  const viewport = useMediaQuery(LAPTOP_QUERY) ? 'laptop' : 'phone';
  const theme = useActiveTheme();
  const { data: passport } = usePassport();
  const setMode = useBrataraStore((s) => s.setMode);
  const toggle = useBrataraStore((s) => s.toggle);
  const open = useBrataraStore((s) => s.open);
  const t = useMessages(ticketMessages);
  const purchase = useLatestPurchase();
  const cart = useBrataraStore((s) => s.cartCount);
  const activity = useBrataraStore(selectCurrentActivity);
  const { content, announcement } = useBandContent(activity);

  useEffect(() => {
    setMode(mode);
  }, [mode, setMode]);
  useDismissAfterVisible(activity);
  usePassportRewards();
  useBrataraHotkey();
  useSpokenAnnouncements(announcement);

  const level = passport?.level ?? 1;
  const stamps = earnedCount(passport);
  const levelName = p.levelName(level);
  const ticket = purchase && {
    eyebrow: t.band.eyebrow,
    line: t.band.line(purchase.eventName, purchase.tickets.length),
  };

  return (
    <>
      <BrataraBand
        layoutId={BRATARA_LAYOUT_ID}
        openButtonId={BRATARA_OPEN_ID}
        viewport={viewport}
        content={content}
        level={level}
        levelName={levelName}
        stamps={stamps}
        cart={cart}
        brand={theme.name}
        ticket={ticket}
        openLabel={m.openLabel(levelName, stamps, cart, content?.line1 ?? ticket?.line ?? '')}
        onOpen={() => {
          if (ticket && !content && !useBrataraStore.getState().expanded) open('ticket');
          else toggle();
        }}
      />
      {viewport === 'laptop' ? <BrataraPanel /> : <BrataraSheet />}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
