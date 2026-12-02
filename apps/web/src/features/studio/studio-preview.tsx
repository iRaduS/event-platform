import { BrataraBand } from '@/features/bratara/bratara-band';
import { useMessages } from '@/features/i18n/use-messages';
import { passportMessages } from '@/features/passport/messages';
import { studioMessages } from './messages';

const IMAGE =
  'radial-gradient(ellipse 60% 70% at 25% 40%, var(--img-1), transparent 70%), ' +
  'radial-gradient(ellipse 50% 60% at 80% 60%, var(--img-2), transparent 70%), var(--surface-2)';

/**
 * The event page as a phone would show it, in the theme being built. Inert: it only shows the
 * look; the live Brățara in the header already wears the same theme.
 */
export function StudioPreview({ name }: { name: string }) {
  const m = useMessages(studioMessages).preview;
  const p = useMessages(passportMessages);

  return (
    <section aria-label={m.label} className="flex min-w-0 flex-[1.1_1_380px] flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2.5">
        <span className="eyebrow">{m.eyebrow}</span>
        <span className="text-[12.5px] text-fg-2">{m.note}</span>
      </div>
      <div
        inert
        className="overflow-hidden rounded-[24px] border border-line-strong bg-bg p-4 select-none"
      >
        <div className="mx-auto flex max-w-[420px] flex-col gap-4">
          <div className="flex h-[52px] items-center justify-center">
            <BrataraBand
              viewport="phone"
              content={undefined}
              level={2}
              levelName={p.levelName(2)}
              stamps={2}
              cart={0}
              brand={name}
              openLabel=""
            />
          </div>
          <div
            className="relative h-[170px] overflow-hidden rounded-card"
            style={{ background: IMAGE }}
          >
            <span className="absolute bottom-2.5 left-3 font-mono text-[10px] text-fg-2">
              {m.image}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="eyebrow">{m.when}</span>
            <span translate="no" className="type-display text-[28px] break-words">
              {name}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-accent bg-accent-tint p-4">
            <span className="text-[17px] font-bold">{m.tier}</span>
            <span className="text-xs text-fg-2">{m.tierNote}</span>
          </div>
          <span className="type-button grid min-h-[52px] place-items-center rounded-full bg-accent px-6 text-(length:--btn-size) text-on-accent">
            {m.cta}
          </span>
        </div>
      </div>
    </section>
  );
}
