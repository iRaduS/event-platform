import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { defineMessages } from '@/features/i18n/define-messages';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';

const messages = defineMessages({ retry: 'Încearcă din nou' }, { retry: 'Try again' });

interface ErrorStateProps {
  /** What did not load, and what to do about it. */
  message: string;
  onRetry: () => void;
  className?: string;
}

/** A failed load, announced, with a retry that asks the API again. */
export function ErrorState({ message, onRetry, className }: ErrorStateProps) {
  const m = useMessages(messages);
  return (
    <div role="alert" className={cn('flex flex-col items-start gap-3', className)}>
      <p className="max-w-[56ch] text-base leading-normal">{message}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        <RotateCw aria-hidden="true" strokeWidth={2.4} />
        {m.retry}
      </Button>
    </div>
  );
}
