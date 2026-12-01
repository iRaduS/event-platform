import { Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/features/i18n/use-messages';
import { eventMessages } from './messages';

/** The plan's cut version: "Cumpără cu gașca" copies an invite link to the event. */
export function GangInvite({ eventId }: { eventId: string }) {
  const m = useMessages(eventMessages).gang;
  const copy = async () => {
    const link = new URL(`/e/${eventId}`, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      toast.success(m.copied, { description: m.copiedBody });
    } catch {
      toast(m.manual, { description: link, duration: 12_000 });
    }
  };

  return (
    <Button
      variant="secondary"
      className="border-fg"
      onClick={() => {
        void copy();
      }}
    >
      <Users aria-hidden="true" />
      {m.cta}
    </Button>
  );
}
