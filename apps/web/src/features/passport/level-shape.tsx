import type { PassportLevel } from '@eps/contracts';
import { levelColor } from './level';

interface LevelShapeProps {
  level: PassportLevel;
  size: number;
}

/** Level is never colour alone: circle, diamond, triangle, star (design). */
export function LevelShape({ level, size }: LevelShapeProps) {
  const color = levelColor(level);
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" className="block">
      {level === 1 && <circle cx="6" cy="6" r="4" fill="none" stroke={color} strokeWidth="2" />}
      {level === 2 && <path d="M6 1 L11 6 L6 11 L1 6 Z" fill={color} />}
      {level === 3 && <path d="M6 1.2 L11 10.5 H1 Z" fill={color} />}
      {level === 4 && (
        <path
          d="M6 .6l1.6 3.6 3.9.4-2.9 2.6.8 3.8L6 9.1 2.6 11l.8-3.8L.5 4.6l3.9-.4z"
          fill={color}
        />
      )}
    </svg>
  );
}
