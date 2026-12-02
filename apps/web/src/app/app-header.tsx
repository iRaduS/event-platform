import { Link } from 'react-router';
import { A11yToggle } from '@/features/a11y/a11y-toggle';
import { BrataraHost } from '@/features/bratara/bratara-host';
import { LAPTOP_QUERY } from '@/features/bratara/layout';
import { type BrataraMode, selectCurrentActivity, useBrataraStore } from '@/features/bratara/store';
import { LocaleSwitch } from '@/features/i18n/locale-switch';
import { useLocaleStore } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { useActiveTheme } from '@/features/theme/active-theme';
import { cn } from '@/lib/utils';
import { useMediaQuery } from '@/shared/use-media-query';
import { MainNav } from './main-nav';
import { shellMessages } from './shell-messages';

/** Header: brand slot and nav, the Brățara in the centre, the language switch on the right. */
export function AppHeader({ brataraMode }: { brataraMode: BrataraMode }) {
  const m = useMessages(shellMessages);
  const theme = useActiveTheme();
  const laptop = useMediaQuery(LAPTOP_QUERY);
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const busy = useBrataraStore((s) => selectCurrentActivity(s) !== undefined);
  // On the phone a live activity takes the whole header width, so the sides step aside.
  const sides = cn(
    'flex items-center gap-4 transition-opacity',
    !laptop && busy && 'invisible opacity-0',
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
      <div className="relative flex h-14 items-center justify-between gap-4 px-4 md:h-[72px] md:px-7">
        <div className={sides}>
          <Link
            to="/"
            aria-label={m.home(theme.name)}
            className="inline-flex min-h-11 min-w-11 items-center"
          >
            <span className="flex max-w-[78px] flex-col gap-px rounded-md border border-dashed border-line-strong px-2 py-[5px] font-mono text-[9px] leading-[1.15] tracking-[0.1em] text-fg-2 md:max-w-[220px] md:text-[10.5px]">
              <span>{m.logo}</span>
              <span translate="no" className="truncate text-fg uppercase">
                {theme.name}
              </span>
            </span>
          </Link>
          {laptop && <MainNav />}
        </div>
        <div className={sides}>
          {laptop && <A11yToggle className="max-xl:hidden" />}
          <LocaleSwitch
            label={m.language}
            names={m.languages}
            locale={locale}
            onChange={setLocale}
          />
        </div>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="pointer-events-auto flex">
            <BrataraHost mode={brataraMode} />
          </div>
        </div>
      </div>
    </header>
  );
}
