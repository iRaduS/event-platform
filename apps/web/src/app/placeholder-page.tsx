import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/features/i18n/use-messages';
import { shellMessages } from './shell-messages';

type Screen = keyof (typeof shellMessages)['ro']['placeholder']['titles'];

interface PlaceholderPageProps {
  screen: Screen;
  /** Replaces the screen's generic title, e.g. with the event's name. */
  title?: string;
}

/** A route owned by a later plan step: a title and a way back, nothing pretend. */
export function PlaceholderPage({ screen, title }: PlaceholderPageProps) {
  const m = useMessages(shellMessages);
  return (
    <section className="mx-auto flex w-full max-w-[980px] flex-col items-start gap-4 px-5 py-12 md:px-16">
      <span className="eyebrow">{m.placeholder.eyebrow}</span>
      <h1 className="type-display type-h2">{title ?? m.placeholder.titles[screen]}</h1>
      <p className="max-w-[52ch] text-base text-fg-2">{m.placeholder.body}</p>
      <Button variant="secondary" size="sm" asChild>
        <Link to="/">{m.placeholder.back}</Link>
      </Button>
    </section>
  );
}
