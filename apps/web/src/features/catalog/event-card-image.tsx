import type { CatalogEvent } from '@eps/contracts';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { catalogMessages } from './messages';

const ART =
  'radial-gradient(circle at 22% 30%, var(--img-1), transparent 55%), ' +
  'radial-gradient(circle at 82% 72%, var(--img-2), transparent 58%), ' +
  'radial-gradient(circle at 62% 12%, var(--img-3), transparent 42%), ' +
  'repeating-linear-gradient(135deg, rgba(255,255,255,.045) 0 1px, transparent 1px 9px), #050505';

interface EventCardImageProps {
  event: CatalogEvent;
  hero: boolean;
  badge?: string;
}

/** Photo slot with labelled placeholders: no real photos or logos in the prototype. */
export function EventCardImage({ event, hero, badge }: EventCardImageProps) {
  const m = useMessages(catalogMessages);
  return (
    <div
      className={cn('relative', hero ? 'min-h-60 flex-[1_1_340px]' : 'h-[170px] flex-none')}
      style={{ background: ART }}
    >
      <span className="absolute top-3.5 left-3.5 rounded-md border border-dashed border-white/55 bg-black/35 px-2 py-[5px] font-mono text-[10px] tracking-[0.12em] text-white uppercase">
        {m.logo(event.theme.name)}
      </span>
      {badge && (
        <span className="eyebrow absolute top-3.5 right-3.5 rounded-full bg-accent px-2.5 py-1.5 text-[11px] text-on-accent">
          {badge}
        </span>
      )}
      <span className="absolute bottom-3 left-3.5 font-mono text-[10px] text-white/80">
        {m.photo(event.name)}
      </span>
    </div>
  );
}
