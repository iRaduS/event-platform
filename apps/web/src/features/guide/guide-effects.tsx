import { animation } from './guide-motion';

interface OrbitProps {
  cx: number;
  cy: number;
  radius: number;
  durationS: number;
  still: boolean;
}

/** Three dots circling the avatar while it thinks. */
export function Orbit({ cx, cy, radius, durationS, still }: OrbitProps) {
  return (
    <g
      className={animation(still, 'animate-[eps-spin_2s_linear_infinite]')}
      style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: `${durationS}s` }}
    >
      {[0, 1, 2].map((i) => {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        return (
          <circle
            key={i}
            cx={cx + radius * Math.cos(angle)}
            cy={cy + radius * Math.sin(angle)}
            r={2.8}
            fill="var(--accent)"
          />
        );
      })}
    </g>
  );
}

interface SparklesProps {
  points: readonly (readonly [number, number])[];
  colors: readonly [string, string];
  still: boolean;
}

/** Diamond sparkles that pop around the avatar when it celebrates. */
export function Sparkles({ points, colors, still }: SparklesProps) {
  return points.map(([x, y], i) => (
    <g
      key={`${x}-${y}`}
      className={animation(still, 'animate-[eps-pop_1.3s_ease-out_infinite]')}
      style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${i * 0.18}s` }}
    >
      <rect
        x={x - 2.2}
        y={y - 2.2}
        width={4.4}
        height={4.4}
        transform={`rotate(45 ${x} ${y})`}
        fill={colors[i % 2]}
      />
    </g>
  ));
}
