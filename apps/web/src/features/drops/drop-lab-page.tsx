import { Skeleton } from '@/components/ui/skeleton';
import { useEvents } from '@/features/catalog/use-events';
import { dateFormatter } from '@/features/i18n/formatters';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { useActiveTheme } from '@/features/theme/active-theme';
import { ErrorState } from '@/shared/states/error-state';
import { HoldResponses } from './hold-responses';
import { dropLabMessages } from './messages';
import { TierStats } from './tier-stats';
import { useDropStats } from './use-drop-stats';

const COMMAND = 'make drop-test';

/** `/lab/drop`, in the platform theme: live counts from GET /drops/stats, nothing else. */
export default function DropLabPage() {
  const m = useMessages(dropLabMessages);
  const locale = useLocale();
  const theme = useActiveTheme();
  const { data: stats, isPending, isError, refetch } = useDropStats();
  const names = new Map(useEvents().data?.items.map((e) => [e.id, e.name]));
  const time = (iso: string) =>
    dateFormatter(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(
      new Date(iso),
    );

  return (
    <section className="mx-auto flex w-full max-w-[1100px] flex-col gap-7 px-5 pt-5 pb-14 md:px-16">
      <div className="flex flex-col gap-2.5">
        <span className="eyebrow">{m.eyebrow(theme.name)}</span>
        <h1 className="type-display type-h1">{m.title}</h1>
        <p className="max-w-[64ch] text-base leading-normal text-fg-2">
          {m.intro}{' '}
          <code className="rounded-md border whitespace-nowrap border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[14px] text-fg">
            {COMMAND}
          </code>
          .
        </p>
        {stats && (
          <p className="flex items-center gap-2 text-[13px] text-fg-2">
            <span aria-hidden="true" className="size-2 rounded-full bg-fg" />
            <time dateTime={stats.updatedAt}>{m.live(time(stats.updatedAt))}</time>
          </p>
        )}
      </div>
      {isError && <ErrorState message={m.error} onRetry={() => void refetch()} />}
      {stats ? (
        <>
          {stats.tiers.length === 0 && <p className="text-[15px] text-fg-2">{m.empty}</p>}
          {stats.tiers.map((tier) => (
            <TierStats
              key={tier.tierId}
              tier={tier}
              eventName={names.get(tier.eventId) ?? tier.eventId}
            />
          ))}
          <HoldResponses responses={stats.responses} />
        </>
      ) : (
        isPending && (
          <div aria-busy="true" aria-label={m.loading} className="flex flex-col gap-4">
            <Skeleton className="h-64 rounded-card" />
            <Skeleton className="h-28 rounded-card" />
          </div>
        )
      )}
    </section>
  );
}
