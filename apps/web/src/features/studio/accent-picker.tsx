import { useId } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMessages } from '@/features/i18n/use-messages';
import { numberFormatter } from '@/features/i18n/formatters';
import { useLocale } from '@/features/i18n/locale-store';
import { studioMessages } from './messages';
import { isHexColor, STUDIO_SWATCHES, studioContrast } from './studio-theme';

interface AccentPickerProps {
  accent: string;
  onAccent: (accent: string) => void;
}

/** Swatches plus the native colour input; only a valid #rrggbb ever leaves this component. */
export function AccentPicker({ accent, onAccent }: AccentPickerProps) {
  const m = useMessages(studioMessages).theme;
  const locale = useLocale();
  const labelId = useId();
  const { onAccent: ink, ratio } = studioContrast(accent);
  const pick = (value: string) => {
    if (isHexColor(value)) onAccent(value.toUpperCase());
  };

  return (
    <div className="flex flex-col gap-2.5">
      <span id={labelId} className="text-[13.5px] font-semibold text-fg-2">
        {m.accent(accent)}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          value={accent}
          onValueChange={pick}
          aria-labelledby={labelId}
          className="flex-wrap gap-2"
        >
          {STUDIO_SWATCHES.map((swatch) => (
            <ToggleGroupItem
              key={swatch}
              value={swatch}
              aria-label={m.swatch(swatch)}
              className="size-11 rounded-full! border-2 border-transparent p-[3px] data-[state=on]:border-fg data-[state=on]:bg-transparent"
            >
              <span
                aria-hidden="true"
                className="block size-full rounded-full border border-line-strong"
                style={{ background: swatch }}
              />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line-strong px-3 text-[13.5px] font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
          {m.custom}
          <input
            type="color"
            value={accent.toLowerCase()}
            onChange={(e) => {
              pick(e.target.value);
            }}
            className="size-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
          />
        </label>
      </div>
      <p className="text-[13px] leading-[1.45] text-fg-2">
        {m.contrast(
          ink === '#000000' ? m.black : m.white,
          numberFormatter(locale).format(Math.round(ratio * 10) / 10),
        )}
      </p>
    </div>
  );
}
