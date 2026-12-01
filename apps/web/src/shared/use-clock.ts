import { useSyncExternalStore } from 'react';

function subscribeEverySecond(onTick: () => void) {
  const id = setInterval(onTick, 1000);
  return () => {
    clearInterval(id);
  };
}

function subscribeNever() {
  return () => undefined;
}

function currentSecond(): number {
  return Math.floor(Date.now() / 1000);
}

/** Wall-clock time in ms, re-rendering once a second while `active`. */
export function useClock(active: boolean): number {
  return useSyncExternalStore(active ? subscribeEverySecond : subscribeNever, currentSecond) * 1000;
}
