import { useId } from 'react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { cancelSynthesis, speakWithSynthesis } from '@/features/voice/synthesis';
import { cn } from '@/lib/utils';
import { a11yMessages } from './messages';
import { useA11yStore } from './a11y-store';

/** "Mod accesibil", as in the header and the Passport tab of the design. */
export function A11yToggle({ className }: { className?: string }) {
  const m = useMessages(a11yMessages);
  const locale = useLocale();
  const enabled = useA11yStore((s) => s.enabled);
  const setEnabled = useA11yStore((s) => s.setEnabled);
  const id = useId();

  const change = (next: boolean) => {
    setEnabled(next);
    if (next) {
      speakWithSynthesis(m.spokenOn, locale);
      toast(m.turnedOn, { description: m.turnedOnBody });
    } else {
      cancelSynthesis();
      toast(m.turnedOff);
    }
  };

  return (
    <label
      htmlFor={id}
      className={cn(
        'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-full border border-line px-3.5 text-sm font-semibold',
        className,
      )}
    >
      {m.label}
      <span className="flex items-center gap-2">
        <Switch id={id} checked={enabled} onCheckedChange={change} />
        <span aria-hidden="true" className="min-w-6 text-xs font-medium text-fg-2">
          {enabled ? m.on : m.off}
        </span>
      </span>
    </label>
  );
}
