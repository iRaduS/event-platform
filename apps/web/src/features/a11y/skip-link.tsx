import { useMessages } from '@/features/i18n/use-messages';
import { a11yMessages } from './messages';

/** The first stop for the keyboard: past the header and the Brățara, straight to the page. */
export function SkipLink({ targetId }: { targetId: string }) {
  const m = useMessages(a11yMessages);
  return (
    <a
      href={`#${targetId}`}
      onClick={(event) => {
        // Focus moves without a hash in the URL, which the router would otherwise pick up.
        event.preventDefault();
        document.getElementById(targetId)?.focus();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-[calc(env(safe-area-inset-top)+8px)] focus:left-3 focus:z-60 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-full focus:border focus:border-line-strong focus:bg-surface-3 focus:px-4 focus:text-sm focus:font-semibold focus:text-fg"
    >
      {m.skipToContent}
    </a>
  );
}
