import { Ban, Clock, ShoppingBag } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { checkoutMessages } from './messages';

interface StateCardProps {
  icon: ReactNode;
  title: string;
  body: string;
  alert?: boolean;
  children: ReactNode;
}

function StateCard({ icon, title, body, alert = false, children }: StateCardProps) {
  return (
    <div
      role={alert ? 'alert' : undefined}
      className={cn(
        'mt-3 flex flex-col items-start gap-3.5 rounded-card border bg-surface px-[22px] py-7',
        alert ? 'border-alert' : 'border-dashed border-line-strong',
      )}
    >
      <span
        className={cn(
          'grid size-12 place-items-center rounded-full border-[1.5px]',
          alert ? 'border-alert text-alert' : 'border-line-strong text-fg-2',
        )}
      >
        {icon}
      </span>
      <h1 className="type-display type-h2">{title}</h1>
      <p className="text-[15px] leading-normal text-fg-2">{body}</p>
      <div className="flex flex-wrap gap-2.5">{children}</div>
    </div>
  );
}

export function EmptyCart() {
  const m = useMessages(checkoutMessages).empty;
  return (
    <StateCard icon={<ShoppingBag aria-hidden="true" />} title={m.title} body={m.body}>
      <Button asChild>
        <Link to="/universe">{m.cta}</Link>
      </Button>
    </StateCard>
  );
}

export function HoldExpired({
  eventId,
  onHoldAgain,
}: {
  eventId: string;
  onHoldAgain: () => void;
}) {
  const m = useMessages(checkoutMessages).expired;
  return (
    <StateCard alert icon={<Clock aria-hidden="true" />} title={m.title} body={m.body}>
      <Button onClick={onHoldAgain}>{m.again}</Button>
      <Button variant="secondary" asChild>
        <Link to={`/e/${eventId}`}>{m.back}</Link>
      </Button>
    </StateCard>
  );
}

interface SoldOutProps {
  tierName: string;
  onWaitlist: () => void;
  onOther: () => void;
}

export function TierSoldOut({ tierName, onWaitlist, onOther }: SoldOutProps) {
  const m = useMessages(checkoutMessages).soldOut;
  return (
    <StateCard alert icon={<Ban aria-hidden="true" />} title={m.title} body={m.body(tierName)}>
      <Button onClick={onOther}>{m.other}</Button>
      <Button variant="secondary" className="border-fg" onClick={onWaitlist}>
        {m.waitlist}
      </Button>
    </StateCard>
  );
}

export function HoldFailed({
  rateLimited,
  onRetry,
}: {
  rateLimited: boolean;
  onRetry: () => void;
}) {
  const m = useMessages(checkoutMessages);
  return (
    <div role="alert" className="mt-3 flex flex-col items-start gap-3">
      <p className="text-base">{rateLimited ? m.rateLimited : m.failed}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {m.retry}
      </Button>
    </div>
  );
}

export function Holding() {
  const m = useMessages(checkoutMessages);
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <p role="status" className="text-sm text-fg-2">
        {m.holding}
      </p>
      <Skeleton className="h-44 rounded-card" />
      <Skeleton className="h-28" />
    </div>
  );
}
