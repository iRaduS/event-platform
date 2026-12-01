import { claspLabel } from './band-content';

/** The clasp carries the brand's name as text, never a logo. */
export function BandClasp({ brand }: { brand: string }) {
  return (
    <span
      aria-hidden="true"
      title={brand}
      className="grid w-[26px] shrink-0 place-items-center self-stretch rounded-[9px] border border-line-strong"
      style={{
        background:
          'linear-gradient(180deg, color-mix(in srgb, var(--text) 10%, transparent), transparent 40%), var(--surface-3)',
      }}
    >
      <span className="rotate-180 rounded-[4px] border border-dashed border-line-strong px-px py-[3px] font-mono text-[7.5px] font-semibold tracking-[0.14em] text-fg-2 [writing-mode:vertical-rl]">
        {claspLabel(brand)}
      </span>
    </span>
  );
}
