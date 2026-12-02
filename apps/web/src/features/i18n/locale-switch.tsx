import { type Locale, localeSchema } from '@eps/contracts';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

interface LocaleSwitchProps {
  label: string;
  names: Record<Locale, string>;
  locale: Locale;
  onChange: (locale: Locale) => void;
}

/** RO / EN, as a two-option toggle group. */
export function LocaleSwitch({ label, names, locale, onChange }: LocaleSwitchProps) {
  return (
    <ToggleGroup
      type="single"
      value={locale}
      onValueChange={(value) => {
        const parsed = localeSchema.safeParse(value);
        if (parsed.success) onChange(parsed.data);
      }}
      aria-label={label}
      spacing={0}
      className="rounded-full border border-line p-0.5"
    >
      {localeSchema.options.map((option) => (
        <ToggleGroupItem
          key={option}
          value={option}
          aria-label={names[option]}
          className="min-h-11 min-w-11 rounded-full! px-2.5 font-mono text-xs font-semibold text-fg-2 uppercase data-[state=on]:bg-surface-3 data-[state=on]:text-fg"
        >
          {option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
