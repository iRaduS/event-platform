import type { CatalogEvent } from '@eps/contracts';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { catalogMessages } from '@/features/catalog/messages';
import { useMessages } from '@/features/i18n/use-messages';
import { eventMessages } from './messages';

const ART =
  'linear-gradient(180deg, rgba(0,0,0,.3), transparent 40%, rgba(0,0,0,.75)), ' +
  'radial-gradient(ellipse 60% 70% at 25% 40%, var(--img-1), transparent 70%), ' +
  'radial-gradient(ellipse 50% 60% at 80% 60%, var(--img-2), transparent 70%), ' +
  'radial-gradient(ellipse 30% 40% at 60% 10%, var(--img-3), transparent 70%), ' +
  'repeating-linear-gradient(135deg, rgba(255,255,255,.04) 0 1px, transparent 1px 10px), #040404';

const PAD = 'px-5 md:px-16';

/** Photo slot with labelled placeholders (no real photos or logos) and the way back. */
export function EventHero({ event }: { event: CatalogEvent }) {
  const m = useMessages(eventMessages);
  const c = useMessages(catalogMessages);
  return (
    <div className="relative h-[clamp(240px,32vw,420px)]" style={{ background: ART }}>
      <div className={`absolute inset-x-0 top-3 flex items-center justify-between gap-2.5 ${PAD}`}>
        <Link
          to="/universe"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/35 bg-black/45 px-3.5 text-sm font-semibold text-white"
        >
          <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={2.4} />
          {m.back}
        </Link>
        <span className="rounded-md border border-dashed border-white/55 bg-black/40 px-2 py-1.5 font-mono text-[10.5px] tracking-[0.12em] text-white uppercase">
          {c.logo(event.theme.name)}
        </span>
      </div>
      <span className={`absolute bottom-3.5 left-0 font-mono text-[10.5px] text-white/85 ${PAD}`}>
        {c.photo(event.name)}
      </span>
    </div>
  );
}
