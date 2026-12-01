import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { quizMessages } from './messages';

interface QuizHeaderProps {
  /** Shown as "step n of 3" plus the progress bar; the swipe passes its own label. */
  label: string;
  step?: number;
  onBack: () => void;
  onSkip: () => void;
}

/** Back, where you are, and "skip": every screen of the quiz can be skipped. */
export function QuizHeader({ label, step, onBack, onSkip }: QuizHeaderProps) {
  const m = useMessages(quizMessages);
  return (
    <div className="flex flex-col gap-[26px]">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="inline" onClick={onBack} className="text-fg-2">
          <ArrowLeft data-icon="inline-start" strokeWidth={2.4} />
          {m.back}
        </Button>
        <span className="text-[13px] font-semibold text-fg-2">{label}</span>
        <Button variant="link" size="inline" onClick={onSkip}>
          {m.skip}
        </Button>
      </div>
      {step !== undefined && (
        <div
          role="progressbar"
          aria-label={m.progress}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step}
          className="grid grid-cols-3 gap-1.5"
        >
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={cn('h-1 rounded-[2px]', n <= step ? 'bg-accent' : 'bg-line-strong')}
            />
          ))}
        </div>
      )}
    </div>
  );
}
