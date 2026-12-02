import type { PassportLevel } from '@eps/contracts';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { LevelShape } from './level-shape';
import { passportMessages } from './messages';
import { passportPageMessages } from './page-messages';

const LEVELS: readonly PassportLevel[] = [1, 2, 3, 4];

/** The four levels with the stamps each needs; the current one is outlined. */
export function LevelLadder({ level }: { level: PassportLevel }) {
  const p = useMessages(passportMessages);
  const m = useMessages(passportPageMessages);

  return (
    <ol aria-label={m.levels} className="flex flex-[1_1_340px] flex-col gap-1.5">
      {LEVELS.map((n, i) => {
        const current = n === level;
        return (
          <li
            key={n}
            aria-current={current ? 'step' : undefined}
            className={cn(
              'flex min-h-[50px] items-center gap-3 rounded-xl bg-surface-2 px-3.5',
              current ? 'border-2 border-fg' : 'border border-line',
            )}
          >
            <LevelShape level={n} size={18} />
            <span className="flex-1 text-[15px] font-bold">{p.levelName(n)}</span>
            <span className="text-[13px] text-fg-2">{m.ranges[i]}</span>
            <span className="min-w-16 text-right text-[11.5px] font-bold tracking-[0.06em] uppercase">
              {current ? m.here : n < level ? m.reached : ''}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
