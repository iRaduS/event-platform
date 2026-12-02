import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/features/i18n/use-messages';
import { checkoutMessages } from './messages';

interface PayFailedAlertProps {
  onRetry: () => void;
  onOtherMethod: () => void;
}

/** A declined (simulated) payment: nothing was charged, the hold still stands. */
export function PayFailedAlert({ onRetry, onOtherMethod }: PayFailedAlertProps) {
  const m = useMessages(checkoutMessages).payFailed;
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border-[1.5px] border-danger bg-surface p-4"
    >
      <TriangleAlert aria-hidden="true" className="mt-px size-[22px] shrink-0 text-danger" />
      <div className="flex flex-col gap-1.5">
        <strong className="text-[15.5px]">{m.title}</strong>
        <span className="text-sm leading-[1.45] text-fg-2">{m.body}</span>
        <div className="mt-1 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="border-fg"
            onClick={onRetry}
          >
            {m.retry}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onOtherMethod}>
            {m.other}
          </Button>
        </div>
      </div>
    </div>
  );
}
