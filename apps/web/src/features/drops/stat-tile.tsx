import { numberFormatter } from '@/features/i18n/formatters';
import { useLocale } from '@/features/i18n/locale-store';

interface StatTileProps {
  label: string;
  value: number;
}

/** One count from the endpoint, inside a `<dl>`: read as "label, value", shown figure first. */
export function StatTile({ label, value }: StatTileProps) {
  const locale = useLocale();
  return (
    <div className="flex min-w-0 flex-col-reverse gap-1 rounded-xl border border-line bg-surface-2 px-4 py-3.5">
      <dt className="text-[13px] text-fg-2">{label}</dt>
      <dd className="text-[28px] leading-none font-bold tabular-nums">
        {numberFormatter(locale).format(value)}
      </dd>
    </div>
  );
}
