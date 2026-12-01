import { BrataraBand } from '@/features/bratara/bratara-band';
import type { Theme } from '@eps/contracts';
import type { Viewport } from '@/features/bratara/layout';
import { brataraMessages } from '@/features/bratara/messages';
import { useMessages } from '@/features/i18n/use-messages';
import { passportMessages } from '@/features/passport/messages';
import { BUILTIN_THEMES } from '@/features/theme/builtin-themes';
import { ThemeScope } from '@/features/theme/theme-scope';
import { boardSamples } from './board-samples';
import { labMessages } from './messages';

const COLUMNS: readonly { theme: Theme; viewport: Viewport }[] = [
  { theme: BUILTIN_THEMES.nibiru, viewport: 'phone' },
  { theme: BUILTIN_THEMES.nibiru, viewport: 'laptop' },
  { theme: BUILTIN_THEMES['beach-please'], viewport: 'phone' },
  { theme: BUILTIN_THEMES['beach-please'], viewport: 'laptop' },
];

/** Every state, both themes, both viewports, side by side, like the design board. */
export function BrataraBoard() {
  const m = useMessages(labMessages);
  const b = useMessages(brataraMessages);
  const p = useMessages(passportMessages);
  const rows = boardSamples(m.samples, b.hold.left('09:42'));
  return (
    // A picture of every state: inert, so its sample buttons stay out of the tab order.
    <div inert className="overflow-x-auto pb-2">
      <div className="grid w-max grid-cols-[repeat(2,400px_500px)] gap-2.5">
        {COLUMNS.map(({ theme, viewport }) => (
          <span
            key={`${theme.id}-${viewport}`}
            className="font-mono text-xs tracking-[0.06em] text-fg-2 uppercase"
          >
            {theme.name} · {viewport === 'phone' ? m.phone : m.laptop}
          </span>
        ))}
        {rows.map((content, row) =>
          COLUMNS.map(({ theme, viewport }) => (
            <ThemeScope
              key={`${String(row)}-${theme.id}-${viewport}`}
              theme={theme}
              className="flex h-[84px] items-center justify-center rounded-[14px] px-4"
            >
              <BrataraBand
                viewport={viewport}
                content={content}
                level={2}
                levelName={p.levelName(2)}
                stamps={2}
                cart={4}
                brand={theme.name}
                openLabel={`${theme.name} · ${content?.line1 ?? m.activities.idle}`}
              />
            </ThemeScope>
          )),
        )}
      </div>
    </div>
  );
}
