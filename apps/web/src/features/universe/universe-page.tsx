import { Orbit } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { EventCard } from '@/features/catalog/event-card';
import { useMessages } from '@/features/i18n/use-messages';
import { useProfileStore } from '@/features/profile/profile-store';
import { useSaveProfile } from '@/features/profile/profile-api';
import { EmptyState } from '@/shared/states/empty-state';
import { ErrorState } from '@/shared/states/error-state';
import { universeMessages } from './messages';
import { ReasonChips } from './reason-chips';
import { UniverseSkeleton } from './universe-skeleton';
import { useUniverse } from './use-universe';

/** `/universe`: the top match with its reasons, three more, and "not for me" to reorder. */
export function UniversePage() {
  const m = useMessages(universeMessages);
  const { profile, matches, loading, error, empty, retry } = useUniverse();
  const dislike = useProfileStore((s) => s.dislike);
  const saveProfile = useSaveProfile();
  const [top, ...rest] = matches;
  const { energy, group, sound } = profile.answers;
  const answered = [energy, group, sound.length > 0 ? sound : undefined].filter(Boolean).length;
  const basis =
    answered + profile.liked.length > 0 ? m.basis(answered, profile.liked.length) : m.noQuiz;

  const notForMe = () => {
    if (!top) return;
    dislike(top.event.id);
    const { answers, liked, disliked } = useProfileStore.getState();
    saveProfile.mutate({ answers, liked, disliked });
  };

  return (
    <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-[26px] px-5 pt-5 pb-14 md:px-16">
      <div className="flex flex-col gap-2.5">
        <span className="eyebrow">{m.eyebrow}</span>
        <h1 className="type-display type-h1">{top ? m.title(top.event.name) : m.eyebrow}</h1>
        <p className="max-w-[52ch] text-base leading-normal text-fg-2">
          {basis} {m.totals}
        </p>
      </div>
      {loading && <UniverseSkeleton label={m.loading} />}
      {error && !top && <ErrorState message={m.error} onRetry={retry} />}
      {empty && (
        <EmptyState icon={Orbit} title={m.emptyTitle} body={m.emptyBody}>
          <Button variant="secondary" size="sm" asChild>
            <Link to="/quiz">{m.retake}</Link>
          </Button>
        </EmptyState>
      )}
      {top && (
        <>
          <ReasonChips heading={m.why(top.event.name)} reasons={top.reco.reasons} />
          <EventCard
            event={top.event}
            variant="hero"
            badge={m.topMatch}
            cta={m.see(top.event.name)}
          />
          <Button variant="secondary" size="sm" onClick={notForMe} className="self-start">
            {m.notForMe}
          </Button>
          <h2 className="type-display type-h3 mt-2">{m.more}</h2>
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
            {rest.map(({ event }) => (
              <li key={event.id}>
                <EventCard event={event} variant="card" cta={m.seeShort} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
