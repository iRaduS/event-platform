import { Skeleton } from '@/components/ui/skeleton';
import { useMessages } from '@/features/i18n/use-messages';
import { useActiveTheme } from '@/features/theme/active-theme';
import { ErrorState } from '@/shared/states/error-state';
import { LevelCard } from './level-card';
import { LevelLadder } from './level-ladder';
import { passportMessages } from './messages';
import { NoStamps } from './no-stamps';
import { passportPageMessages } from './page-messages';
import { PerksList } from './perks-list';
import { StampCard } from './stamp-card';
import { earnedCount, usePassport } from './use-passport';

/** `/passport`, in the platform theme: level, the five stamps and demo perks, all from the server. */
export default function PassportPage() {
  const m = useMessages(passportPageMessages);
  const p = useMessages(passportMessages);
  const theme = useActiveTheme();
  const { data: passport, isPending, refetch } = usePassport();

  return (
    <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-7 px-5 pt-5 pb-14 md:px-16">
      <div className="flex flex-col gap-2.5">
        <span className="eyebrow">{m.eyebrow(theme.name)}</span>
        <h1 className="type-display type-h1">{m.title}</h1>
        <p className="max-w-[56ch] text-base leading-normal text-fg-2">{m.intro}</p>
      </div>
      {passport ? (
        <>
          <div className="flex flex-wrap items-stretch gap-4">
            <LevelCard level={passport.level} stamps={earnedCount(passport)} />
            <LevelLadder level={passport.level} />
          </div>
          <section aria-labelledby="passport-stamps" className="flex flex-col gap-3">
            <h2 id="passport-stamps" className="text-xl font-bold">
              {m.stampsTitle}
            </h2>
            {earnedCount(passport) === 0 && <NoStamps />}
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,164px),1fr))] gap-3">
              {passport.stamps.map((stamp, i) => (
                <StampCard key={stamp.id} stamp={stamp} index={i} />
              ))}
            </ol>
          </section>
          <PerksList level={passport.level} />
        </>
      ) : isPending ? (
        <div aria-busy="true" aria-label={m.loading} className="flex flex-col gap-4">
          <Skeleton className="h-40 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
        </div>
      ) : (
        <ErrorState message={p.error} onRetry={() => void refetch()} />
      )}
    </section>
  );
}
