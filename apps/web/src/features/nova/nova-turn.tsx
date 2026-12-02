import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { novaMessages } from './messages';
import type { NovaTurn as Turn } from './nova-store';

/** The question, Nova's checked steps and her (streamed) answer. */
export function NovaTurn({ turn }: { turn: Turn }) {
  const m = useMessages(novaMessages);
  const working = turn.state === 'working';

  return (
    <>
      <p className="max-w-[82%] self-end rounded-[18px_18px_4px_18px] bg-accent px-3.5 py-[11px] text-[15px] leading-[1.4] font-medium text-on-accent">
        {turn.question}
      </p>
      {turn.steps.length > 0 && (
        <div className="flex flex-col gap-2 self-stretch rounded-2xl border border-line bg-surface-2 p-3.5">
          <span className="eyebrow">{working ? m.working : m.finished}</span>
          <ul className="flex flex-col gap-1.5">
            {turn.steps.map((step) => {
              const done = step.status === 'done';
              return (
                <li
                  key={step.id}
                  className={cn(
                    'flex min-h-[26px] items-center gap-2.5 text-sm',
                    done ? 'text-fg' : 'text-fg-2',
                  )}
                >
                  <span aria-hidden="true" className="grid size-[18px] place-items-center">
                    {done ? (
                      <Check className="size-4 text-accent" strokeWidth={3} />
                    ) : (
                      <span className="size-3.5 rounded-full border-2 border-accent border-r-transparent motion-safe:animate-[eps-spin_0.8s_linear_infinite]" />
                    )}
                  </span>
                  <span>{step.label}</span>
                  <span className="sr-only">{done ? m.stepDone : m.stepRunning}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {turn.answer && (
        <div className="flex max-w-[90%] flex-col gap-1.5 self-start">
          <p className="rounded-[18px_18px_18px_4px] bg-surface-3 px-3.5 py-3 text-[15px] leading-[1.45]">
            {turn.answer}
          </p>
          {turn.mode === 'demo' && (
            <Badge variant="outline" className="self-start">
              {m.demo}
            </Badge>
          )}
        </div>
      )}
    </>
  );
}
