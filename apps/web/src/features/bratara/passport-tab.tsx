import { STAMP_IDS } from '@eps/contracts';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { A11yToggle } from '@/features/a11y/a11y-toggle';
import { useMessages } from '@/features/i18n/use-messages';
import { levelColor, stampsToNextLevel } from '@/features/passport/level';
import { LevelShape } from '@/features/passport/level-shape';
import { passportMessages } from '@/features/passport/messages';
import { NoStamps } from '@/features/passport/no-stamps';
import { passportPageMessages } from '@/features/passport/page-messages';
import { earnedCount, usePassport } from '@/features/passport/use-passport';
import { cn } from '@/lib/utils';
import { ErrorState } from '@/shared/states/error-state';
import { useBrataraStore } from './store';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

/** Level card and the five stamps, from the server's passport. */
export function PassportTab() {
  const p = useMessages(passportMessages);
  const { loading } = useMessages(passportPageMessages);
  const close = useBrataraStore((s) => s.close);
  const { data: passport, isPending, refetch } = usePassport();
  if (!passport) {
    return isPending ? (
      <div aria-busy="true" aria-label={loading} className="flex flex-col gap-4">
        <Skeleton className="h-[86px] rounded-2xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    ) : (
      <ErrorState message={p.error} onRetry={() => void refetch()} />
    );
  }
  const level = passport.level;
  const count = earnedCount(passport);
  const toNext = stampsToNextLevel(level, count);
  const earned = new Set(passport.stamps.filter((s) => s.earnedAt).map((s) => s.id));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface-2 p-4">
        <span
          aria-hidden="true"
          className="grid size-[52px] place-items-center rounded-full border-2"
          style={{ borderColor: levelColor(level) }}
        >
          <LevelShape level={level} size={24} />
        </span>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-fg-2">{p.levelOf(level)}</span>
          <span className="text-[22px] font-extrabold">{p.levelName(level)}</span>
          <span className="text-[13px] text-fg-2">
            {toNext === null ? p.maxLevel : p.toNext(toNext, p.levelName(level + 1))}
          </span>
        </div>
      </div>
      {count === 0 && <NoStamps onNavigate={close} />}
      <ol className="flex flex-col gap-1.5">
        {STAMP_IDS.map((id, i) => {
          const done = earned.has(id);
          return (
            <li
              key={id}
              className={cn(
                'flex min-h-12 items-center gap-3 rounded-xl border border-line-strong px-3',
                !done && 'border-dashed text-fg-3',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-[26px] place-items-center rounded-full border-[1.5px] font-mono text-[10px] text-fg-2',
                  done ? 'border-fg' : 'border-dashed border-line-strong',
                )}
              >
                {ROMAN[i]}
              </span>
              <span className="flex-1 text-[15px] font-semibold">{p.stamps[id].name}</span>
              <span className="text-xs font-bold tracking-[0.06em] uppercase">
                {done ? p.earned : p.pending}
              </span>
            </li>
          );
        })}
      </ol>
      <Button variant="secondary" className="border-fg" asChild>
        <Link to="/passport" onClick={close}>
          {p.open}
        </Link>
      </Button>
      <A11yToggle className="rounded-[14px] bg-surface-2" />
    </div>
  );
}
