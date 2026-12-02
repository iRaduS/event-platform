export interface BandTicketLabel {
  eyebrow: string;
  line: string;
}

/** Bratara.dc.html `kind="ticket"`: after a purchase the resting band is the ticket. */
export function BandTicket({ eyebrow, line }: BandTicketLabel) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <span className="flex min-w-0 flex-col leading-[1.1]">
        <span className="text-[9.5px] font-extrabold tracking-[0.12em] text-accent">{eyebrow}</span>
        <span className="truncate text-xs font-bold">{line}</span>
      </span>
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 18 18"
        className="ml-auto shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="6"
          height="6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <rect
          x="11"
          y="1"
          width="6"
          height="6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <rect
          x="1"
          y="11"
          width="6"
          height="6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <rect x="11" y="11" width="3" height="3" fill="currentColor" />
        <rect x="14.5" y="14.5" width="2.5" height="2.5" fill="currentColor" />
      </svg>
    </span>
  );
}
