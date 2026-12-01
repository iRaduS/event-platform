import type { CSSProperties } from 'react';
import { Orbit, Sparkles } from './guide-effects';
import { animation, type GuideState } from './guide-motion';

/** Illustration colours of the original astronaut (not brand tokens). */
const SKIN = '#F6F5FA';
const SHADE = '#CFCBDD';
const SUIT = '#E7E4F0';
const VISOR_GLASS = '#15111F';
const FACE = '#FFFFFF';

const LISTEN_WAVES = [
  { d: 'M57.5 22 Q61.5 29 57.5 36', delay: 0 },
  { d: 'M6.5 22 Q2.5 29 6.5 36', delay: 0.4 },
] as const;

interface ArmProps {
  d: string;
  hand: readonly [number, number];
  className?: string;
  style?: CSSProperties;
}

function Arm({ d, hand, className, style }: ArmProps) {
  return (
    <g className={className} style={style}>
      <path d={d} stroke={SUIT} strokeWidth={6.5} strokeLinecap="round" fill="none" />
      <circle cx={hand[0]} cy={hand[1]} r={3.8} fill={SKIN} stroke={SHADE} strokeWidth={1.2} />
    </g>
  );
}

function Face({ state }: { state: GuideState }) {
  const line = { stroke: FACE, fill: 'none', strokeLinecap: 'round' } as const;
  if (state === 'celebrating') {
    return (
      <>
        <path d="M25 31 Q27.3 27.6 29.6 31" strokeWidth={1.8} {...line} />
        <path d="M34.4 31 Q36.7 27.6 39 31" strokeWidth={1.8} {...line} />
        <path d="M28.5 33.6 Q32 37.6 35.5 33.6" strokeWidth={1.5} {...line} />
      </>
    );
  }
  const [y, dx] = state === 'thinking' ? [27.5, 1.5] : [29.5, 0];
  return (
    <>
      <circle cx={27.3 + dx} cy={y} r={2.2} fill={FACE} />
      <circle cx={36.7 + dx} cy={y} r={2.2} fill={FACE} />
      <path d="M29.4 34.2 Q32 36.2 34.6 34.2" strokeWidth={1.5} {...line} />
    </>
  );
}

interface AstronautProps {
  state: GuideState;
  visor: string;
  still: boolean;
}

/** Nova in the Nibiru theme: an original 2D astronaut whose visor takes the level colour. */
export function Astronaut({ state, visor, still }: AstronautProps) {
  return (
    <>
      <g
        className={
          state === 'idle'
            ? animation(still, 'animate-[eps-float_3.2s_ease-in-out_infinite]')
            : undefined
        }
      >
        {state === 'celebrating' && (
          <>
            <Arm d="M19 53 L10 41" hand={[9.5, 40]} />
            <Arm d="M45 53 L54 41" hand={[54.5, 40]} />
          </>
        )}
        {state === 'pointing' && (
          <Arm
            d="M45 54 L58 45"
            hand={[59, 44.5]}
            className={animation(still, 'animate-[eps-wave_1.4s_ease-in-out_infinite]')}
            style={{ transformOrigin: '45px 54px' }}
          />
        )}
        <rect x={14} y={47} width={36} height={22} rx={11} fill={SUIT} />
        <rect x={28} y={53} width={8} height={6} rx={2} fill="var(--accent)" />
        <circle cx={11.5} cy={29} r={4} fill={SHADE} />
        <circle cx={52.5} cy={29} r={4} fill={SHADE} />
        <line
          x1={32}
          y1={8}
          x2={32}
          y2={3.6}
          stroke={SHADE}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx={32} cy={3} r={2.7} fill="var(--accent)" />
        <circle cx={32} cy={28} r={20.5} fill={SKIN} stroke={SHADE} strokeWidth={1.4} />
        <rect x={16} y={18} width={32} height={21} rx={10.5} fill={VISOR_GLASS} />
        <rect x={16} y={18} width={32} height={21} rx={10.5} fill={visor} opacity={0.26} />
        <path
          d="M21.5 25 Q23 20.9 29 20.6"
          fill="none"
          stroke={visor}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Face state={state} />
      </g>
      {state === 'listening' &&
        LISTEN_WAVES.map(({ d, delay }) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2}
            strokeLinecap="round"
            className={animation(still, 'animate-[eps-shimmer_1s_ease-in-out_infinite]')}
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      {state === 'thinking' && <Orbit cx={32} cy={28} radius={27} durationS={2.2} still={still} />}
      {state === 'celebrating' && (
        <Sparkles
          points={[
            [5, 12],
            [59, 9],
            [3, 54],
            [61, 56],
          ]}
          colors={['var(--accent)', visor]}
          still={still}
        />
      )}
    </>
  );
}
