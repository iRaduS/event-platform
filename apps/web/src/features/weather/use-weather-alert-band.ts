import { AGENT_STATIC_TARGETS, type WeatherAlert } from '@eps/contracts';
import { useEffect } from 'react';
import { useBrataraStore } from '@/features/bratara/store';
import { useMessages } from '@/features/i18n/use-messages';
import { scrollIntoViewGently } from '@/shared/scroll-into-view';
import { weatherMessages } from './messages';
import { ALERT_ICONS } from './weather-format';

const SEEN_KEY = 'eps-weather-alerted';
const ALERT_VISIBLE_MS = 7000;

function shownEvents(): string[] {
  try {
    const seen: unknown = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? '[]');
    return Array.isArray(seen) ? seen.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function alreadyShown(eventId: string): boolean {
  return shownEvents().includes(eventId);
}

function markShown(eventId: string): void {
  try {
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...shownEvents(), eventId]));
  } catch {
    // Without storage the alert may repeat on reload; nothing else depends on it.
  }
}

/**
 * The headline weather alert passes through the Brățara once per event per session. It only
 * takes the band (priority after the timer, the queue and Nova); it never opens the Brățara,
 * so it cannot cover a button.
 */
export function useWeatherAlertBand(eventId: string, alert: WeatherAlert | undefined): void {
  const m = useMessages(weatherMessages);
  const push = useBrataraStore((s) => s.push);
  const dismiss = useBrataraStore((s) => s.dismiss);

  useEffect(() => {
    if (!alert || alreadyShown(eventId)) return;
    markShown(eventId);
    const id = `weather:${eventId}`;
    push({
      id,
      kind: 'alert',
      icon: ALERT_ICONS[alert.kind],
      line1: m.alertTitles[alert.kind],
      line2: alert.action,
      announce: alert.message,
      visibleForMs: ALERT_VISIBLE_MS,
      action: {
        label: m.seePlan,
        run: () => {
          dismiss(id);
          const section = document.getElementById(AGENT_STATIC_TARGETS.weatherPlan);
          if (section) scrollIntoViewGently(section);
        },
      },
    });
  }, [eventId, alert, m, push, dismiss]);
}
