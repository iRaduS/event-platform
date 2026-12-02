import { useId } from 'react';
import { Switch } from '@/components/ui/switch';
import { useMessages } from '@/features/i18n/use-messages';
import { voiceMessages } from './messages';
import { useVoiceStore } from './voice-store';

/** Off by default and never on by itself: Nova reads answers only after this is switched on. */
export function VoiceToggle() {
  const m = useMessages(voiceMessages);
  const enabled = useVoiceStore((s) => s.enabled);
  const setEnabled = useVoiceStore((s) => s.setEnabled);
  const id = useId();

  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center justify-between gap-3 border-t border-line px-4"
    >
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-semibold">{m.toggle}</span>
        <span className="text-xs text-fg-2">{m.toggleHint}</span>
      </span>
      <Switch id={id} checked={enabled} onCheckedChange={setEnabled} />
    </label>
  );
}
