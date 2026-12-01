import type { PassportLevel } from '@eps/contracts';
import { GuideAvatar } from '@/features/guide/guide-avatar';
import { levelColor } from '@/features/passport/level';
import { LevelShape } from '@/features/passport/level-shape';
import { cn } from '@/lib/utils';
import { type BandContent, isAlertish } from './band-content';

const RING_RADIUS = 16;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function TimerRing({ progress, alert }: { progress: number; alert: boolean }) {
  const dash = RING_LENGTH * Math.max(0, Math.min(1, progress));
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="absolute inset-0 -rotate-90"
    >
      <circle
        cx="18"
        cy="18"
        r={RING_RADIUS}
        fill="none"
        stroke="var(--line-strong)"
        strokeWidth="2.5"
      />
      <circle
        cx="18"
        cy="18"
        r={RING_RADIUS}
        fill="none"
        stroke={alert ? 'var(--alert)' : 'var(--accent)'}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={`${dash.toFixed(1)} ${RING_LENGTH.toFixed(1)}`}
        className="transition-[stroke-dasharray] duration-900 ease-linear"
      />
    </svg>
  );
}

interface BandAvatarSlotProps {
  content: BandContent | undefined;
  level: PassportLevel;
}

/** Nova (or the timer ring around her) with the level badge: shape plus colour. */
export function BandAvatarSlot({ content, level }: BandAvatarSlotProps) {
  const timer = content?.kind === 'hold' || content?.kind === 'expired' ? content : undefined;
  const offline = content?.kind === 'offline';
  return (
    <span className="relative grid size-9 shrink-0 place-items-center">
      {timer && <TimerRing progress={timer.progress ?? 0} alert={isAlertish(timer)} />}
      {content?.avatarAway ? (
        <span
          aria-hidden="true"
          className="size-[26px] rounded-full border-[1.5px] border-dashed border-fg-3"
        />
      ) : (
        <span className={cn('inline-flex', offline && 'opacity-45 grayscale')}>
          <GuideAvatar state={content?.avatarState ?? 'idle'} size={28} visor={levelColor(level)} />
        </span>
      )}
      <span
        aria-hidden="true"
        className="absolute -right-px -bottom-px grid size-3.5 place-items-center rounded-full border border-line bg-bg"
      >
        <LevelShape level={level} size={9} />
      </span>
    </span>
  );
}
