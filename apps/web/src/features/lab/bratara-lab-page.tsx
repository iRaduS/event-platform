import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMessages } from '@/features/i18n/use-messages';
import { BUILTIN_THEMES } from '@/features/theme/builtin-themes';
import { useScreenTheme } from '@/features/theme/theme-store';
import { BrataraBoard } from './bratara-board';
import { labMessages } from './messages';
import { type LabActivity, useLabTriggers } from './use-lab-triggers';

const LAB_THEMES = ['nibiru', 'beach-please'] as const;
type LabTheme = (typeof LAB_THEMES)[number];

const ACTIVITIES: readonly LabActivity[] = ['hold', 'queue', 'nova', 'alert', 'reward', 'idle'];

function isLabTheme(value: string): value is LabTheme {
  return (LAB_THEMES as readonly string[]).includes(value);
}

/** `/lab/bratara`: trigger each activity on the live Brățara, in either brand theme. */
export function BrataraLabPage() {
  const m = useMessages(labMessages);
  const [themeId, setThemeId] = useState<LabTheme>('nibiru');
  const triggers = useLabTriggers();
  useScreenTheme(BUILTIN_THEMES[themeId]);

  return (
    <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-5 py-8 md:px-16">
      <div className="flex flex-col gap-2.5">
        <span className="eyebrow">{m.eyebrow}</span>
        <h1 className="type-display type-h1">{m.title}</h1>
        <p className="max-w-[60ch] text-base leading-normal text-fg-2">{m.intro}</p>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-bold">{m.theme}</h2>
        <ToggleGroup
          type="single"
          value={themeId}
          onValueChange={(value) => {
            if (isLabTheme(value)) setThemeId(value);
          }}
          aria-label={m.theme}
          className="rounded-full border border-line p-1"
        >
          {LAB_THEMES.map((id) => (
            <ToggleGroupItem
              key={id}
              value={id}
              className="min-h-11 rounded-full! px-4 font-semibold data-[state=on]:bg-accent data-[state=on]:text-on-accent"
            >
              {BUILTIN_THEMES[id].name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-bold">{m.triggers}</h2>
        <div className="flex flex-wrap gap-2.5">
          {ACTIVITIES.map((activity, i) => (
            <Button key={activity} variant="secondary" size="sm" onClick={triggers[activity]}>
              <span className="font-mono text-xs text-fg-2">{i + 1}</span>
              {m.activities[activity]}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="type-display type-h3">{m.board}</h2>
        <p className="text-sm text-fg-2">{m.boardIntro}</p>
        <BrataraBoard />
      </div>
    </section>
  );
}
