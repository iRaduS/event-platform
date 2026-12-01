import { useId } from 'react';
import { Orbit, Sparkles } from './guide-effects';
import { animation, type GuideState } from './guide-motion';

interface OrbProps {
  state: GuideState;
  still: boolean;
}

/** Nova outside Nibiru: a neutral glowing orb in the theme accent, no mascot. */
export function Orb({ state, still }: OrbProps) {
  const gradientId = useId();
  return (
    <>
      <defs>
        <radialGradient id={gradientId} cx="40%" cy="36%" r="64%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="42%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.35} />
        </radialGradient>
      </defs>
      <circle cx={32} cy={32} r={23} fill="var(--accent)" opacity={0.16} />
      {state === 'listening' &&
        [0, 0.8].map((delay) => (
          <circle
            key={delay}
            cx={32}
            cy={32}
            r={16}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={1.6}
            className={animation(still, 'animate-[eps-pulse_1.6s_ease-out_infinite]')}
            style={{ transformOrigin: '32px 32px', animationDelay: `${delay}s` }}
          />
        ))}
      {state === 'pointing' && <path d="M45 25 L59 32 L45 39 Z" fill="var(--accent)" />}
      <circle
        cx={32}
        cy={32}
        r={16}
        fill={`url(#${gradientId})`}
        stroke="var(--accent)"
        strokeOpacity={0.6}
        strokeWidth={1}
        className={
          state === 'idle'
            ? animation(still, 'animate-[eps-float_3s_ease-in-out_infinite]')
            : undefined
        }
      />
      {state === 'thinking' && <Orbit cx={32} cy={32} radius={25} durationS={1.8} still={still} />}
      {state === 'celebrating' && (
        <Sparkles
          points={[
            [8, 14],
            [56, 12],
            [6, 50],
            [58, 52],
          ]}
          colors={['var(--accent)', '#FFFFFF']}
          still={still}
        />
      )}
    </>
  );
}
