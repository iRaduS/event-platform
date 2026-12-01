import { official_videos_youtube as videos, venue } from '@data/seed_facts.json';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useEvents } from '@/features/catalog/use-events';
import { useMessages } from '@/features/i18n/use-messages';
import { useProfileStore } from '@/features/profile/profile-store';
import { DISCOVERY_THEME_ID } from '@/features/theme/builtin-themes';
import { HeroVideo } from './hero-video';
import { portalMessages } from './messages';
import { PortalPoster } from './portal-poster';

const DAY_MS = 86_400_000;
const { start, end } = venue.season_2027;
/** From the seed season, inclusive: never a number typed into the UI. */
const SEASON_DAYS = Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS) + 1;
const video = videos.find((v) => v.brand === DISCOVERY_THEME_ID);

/** `/`: the resort hero, the official video on request, and the way into the quiz. */
export function PortalPage() {
  const m = useMessages(portalMessages);
  const { data } = useEvents();
  const reset = useProfileStore((s) => s.reset);
  const festivals = data?.items.filter((e) => e.kind === 'festival').length;

  return (
    <section className="relative flex min-h-[calc(100dvh-57px)] flex-1 flex-col justify-end overflow-hidden md:min-h-[calc(100dvh-73px)]">
      <PortalPoster />
      {video && <HeroVideo youtubeId={video.id} title={video.title} />}
      <div className="relative mx-auto flex w-full max-w-[1200px] flex-col items-start gap-5 px-5 pb-9 md:px-16 md:pb-22">
        <span className="eyebrow">{m.eyebrow(venue.name, venue.town, start.slice(0, 4))}</span>
        <h1 className="type-display type-h1 max-w-[11ch]">
          {m.title.before}
          <span className="text-accent">{m.title.accent}</span>
          {m.title.after}
        </h1>
        <p className="max-w-[44ch] text-[17px] leading-normal text-fg-2">
          {festivals ? `${m.season(SEASON_DAYS, festivals)} ` : ''}
          {m.pitch}
        </p>
        <Button size="lg" asChild>
          <Link to="/quiz" onClick={reset}>
            {m.cta}
            <ArrowRight data-icon="inline-end" strokeWidth={2.4} />
          </Link>
        </Button>
      </div>
    </section>
  );
}
