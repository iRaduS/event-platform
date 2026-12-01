import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { useMessages } from '@/features/i18n/use-messages';
import { useOnline } from '@/shared/use-online';
import { portalMessages } from './messages';

interface HeroVideoProps {
  youtubeId: string;
  title: string;
}

/**
 * The official embed (youtube-nocookie), loaded only when asked for: no third-party
 * requests or autoplay on arrival, and offline the original poster simply stays.
 */
export function HeroVideo({ youtubeId, title }: HeroVideoProps) {
  const m = useMessages(portalMessages);
  const online = useOnline();
  const [playing, setPlaying] = useState(false);
  const showVideo = online && playing;

  return (
    <>
      {showVideo && (
        <iframe
          title={title}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&playsinline=1`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      )}
      <div className="absolute inset-x-5 top-4 flex items-start justify-between gap-3 md:inset-x-16">
        <span className="rounded-md border border-dashed border-white/50 bg-black/45 px-2.5 py-1.5 font-mono text-[11px] leading-snug text-white">
          {online ? m.video(title) : m.offline}
        </span>
        {online && (
          <button
            type="button"
            aria-label={showVideo ? m.stop : m.play(title)}
            onClick={() => {
              setPlaying(!showVideo);
            }}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-white/40 bg-black/45 text-white"
          >
            {showVideo ? (
              <Pause className="size-4" fill="currentColor" />
            ) : (
              <Play className="size-4" fill="currentColor" />
            )}
          </button>
        )}
      </div>
    </>
  );
}
