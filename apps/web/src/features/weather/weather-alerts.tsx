import type { WeatherAlert } from '@eps/contracts';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { weatherMessages } from './messages';
import { ALERT_ICONS, longDay } from './weather-format';

/** Each rule that fires: an icon, a title, the rule's advice and what to pack for it. */
export function WeatherAlerts({ alerts }: { alerts: WeatherAlert[] }) {
  const m = useMessages(weatherMessages);
  const locale = useLocale();
  if (alerts.length === 0) return null;

  return (
    <ul aria-label={m.alerts} className="flex flex-col gap-2.5">
      {alerts.map((alert) => {
        const Icon = ALERT_ICONS[alert.kind];
        return (
          <li
            key={alert.kind}
            className={cn(
              'flex items-start gap-3 rounded-2xl border bg-surface px-4 py-3.5',
              alert.severity === 'info' ? 'border-line-strong' : 'border-alert',
            )}
          >
            <span
              aria-hidden="true"
              className="grid size-[38px] shrink-0 place-items-center rounded-full bg-surface-3 text-alert"
            >
              <Icon className="size-5" strokeWidth={2} />
            </span>
            {/* The rule's message already opens with its title ("UV ridicat. …"). */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[15px] leading-[1.45]">{alert.message}</span>
              {alert.date && (
                <span className="text-[13px] text-fg-2">
                  {m.alertDay(longDay(alert.date, locale))}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
