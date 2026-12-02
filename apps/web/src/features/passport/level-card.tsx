import type { PassportLevel } from '@eps/contracts';
import { useMessages } from '@/features/i18n/use-messages';
import { levelColor, stampsToNextLevel } from './level';
import { LevelShape } from './level-shape';
import { passportMessages } from './messages';
import { passportPageMessages } from './page-messages';

interface LevelCardProps {
  level: PassportLevel;
  stamps: number;
}

/** The current level: its shape, its name, what the next one needs and the band's stripe. */
export function LevelCard({ level, stamps }: LevelCardProps) {
  const p = useMessages(passportMessages);
  const m = useMessages(passportPageMessages);
  const toNext = stampsToNextLevel(level, stamps);

  return (
    <div className="flex flex-[1_1_300px] flex-col justify-between gap-4 rounded-card border border-line bg-surface p-[22px]">
      <div className="flex items-center gap-[18px]">
        <span
          aria-hidden="true"
          className="grid size-[76px] flex-none place-items-center rounded-full border-2 border-fg"
        >
          <LevelShape level={level} size={34} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[13px] font-semibold text-fg-2">{m.summary(level, stamps)}</span>
          <span className="type-display type-h2">{p.levelName(level)}</span>
          <span className="text-sm text-fg-2">
            {toNext === null ? p.maxLevel : p.toNext(toNext, p.levelName(level + 1))}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span
          aria-hidden="true"
          className="h-1 rounded-[2px] transition-colors duration-500"
          style={{ background: levelColor(level) }}
        />
        <span className="text-xs text-fg-3">{m.stripe}</span>
      </div>
    </div>
  );
}
