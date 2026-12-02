import type { WeatherDay } from '@eps/contracts';
import { CloudSun, type LucideProps, Sun } from 'lucide-react';

const RAINY_FROM = 40;

/** Sun, or sun behind a cloud when rain is likely. */
export function DayIcon({ day, ...props }: { day: WeatherDay } & LucideProps) {
  return day.precipitationProbability >= RAINY_FROM ? (
    <CloudSun aria-hidden="true" {...props} />
  ) : (
    <Sun aria-hidden="true" {...props} />
  );
}
