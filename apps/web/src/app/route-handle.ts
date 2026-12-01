import type { BuiltinThemeId } from '@eps/contracts';
import { useMatches } from 'react-router';

export interface RouteHandle {
  /** A built-in theme, or `screen` when the page supplies one from its data. */
  theme: BuiltinThemeId | 'screen';
  /** At checkout the Brățara shows only the hold timer. */
  bratara?: 'full' | 'timer-only';
}

function isRouteHandle(handle: unknown): handle is RouteHandle {
  return typeof handle === 'object' && handle !== null && 'theme' in handle;
}

/** The deepest matched route's handle. */
export function useRouteHandle(): RouteHandle | undefined {
  const matches = useMatches();
  return matches.map((m) => m.handle).findLast(isRouteHandle);
}
