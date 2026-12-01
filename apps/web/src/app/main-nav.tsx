import { NavLink } from 'react-router';
import { useBrataraStore } from '@/features/bratara/store';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { shellMessages } from './shell-messages';

const ITEM =
  'inline-flex min-h-11 items-center rounded-full px-3.5 text-[15px] font-semibold text-fg hover:bg-surface-3';

/** Laptop navigation. Tickets live in the Brățara, so that item opens its Ticket tab. */
export function MainNav() {
  const m = useMessages(shellMessages);
  const open = useBrataraStore((s) => s.open);
  const linkClass = ({ isActive }: { isActive: boolean }) => cn(ITEM, isActive && 'bg-surface-3');
  return (
    <nav aria-label={m.nav.label} className="flex gap-0.5">
      <NavLink to="/universe" className={linkClass}>
        {m.nav.events}
      </NavLink>
      <button
        type="button"
        className={ITEM}
        onClick={() => {
          open('ticket');
        }}
      >
        {m.nav.tickets}
      </button>
      <NavLink to="/passport" className={linkClass}>
        {m.nav.passport}
      </NavLink>
    </nav>
  );
}
