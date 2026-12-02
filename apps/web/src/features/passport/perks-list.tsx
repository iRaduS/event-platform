import type { PassportLevel } from '@eps/contracts';
import { Check, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { passportPageMessages } from './page-messages';

/** Rewards are a demo: nothing redeems them yet, so the section says so on screen. */
const PERKS = [
  { key: 'presale', level: 2 },
  { key: 'fastLane', level: 3 },
  { key: 'band', level: 4 },
] as const;

export function PerksList({ level }: { level: PassportLevel }) {
  const m = useMessages(passportPageMessages);

  return (
    <section aria-labelledby="passport-perks" className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <h2 id="passport-perks" className="text-xl font-bold">
          {m.perksTitle}
        </h2>
        <Badge variant="outline" className="uppercase">
          {m.demo}
        </Badge>
      </div>
      <ul className="flex flex-col">
        {PERKS.map(({ key, level: needs }) => {
          const unlocked = level >= needs;
          const perk = m.perks[key];
          return (
            <li key={key} className="flex min-h-14 items-center gap-3 border-t border-line">
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-7 flex-none place-items-center rounded-full border-[1.5px] border-fg',
                  !unlocked && 'border-dashed',
                )}
              >
                {unlocked ? (
                  <Check className="size-3.5" strokeWidth={3} />
                ) : (
                  <Lock className="size-[13px]" strokeWidth={2.2} />
                )}
              </span>
              <span
                className={cn('flex-1 text-[15px] font-semibold', !unlocked && 'text-fg-2')}
              >
                {perk.text}
              </span>
              <span className="text-right text-[13px] text-fg-2">
                {perk.from} · {unlocked ? m.unlocked : m.locked}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
