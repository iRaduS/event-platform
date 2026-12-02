import type { DropResponses } from '@eps/contracts';
import { useMessages } from '@/features/i18n/use-messages';
import { dropLabMessages } from './messages';
import { StatTile } from './stat-tile';

const ORDER: readonly (keyof DropResponses)[] = ['created', 'soldOut', 'rateLimited', 'blocked'];

/** How the API answered POST /holds: held, sold out, throttled, blocked by the guards. */
export function HoldResponses({ responses }: { responses: DropResponses }) {
  const m = useMessages(dropLabMessages).responses;
  return (
    <section aria-labelledby="drop-responses" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="drop-responses" className="text-xl font-bold">
          {m.title}
        </h2>
        <p className="text-[13.5px] text-fg-2">{m.note}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {ORDER.map((key) => (
          <StatTile key={key} label={m[key]} value={responses[key]} />
        ))}
      </dl>
    </section>
  );
}
