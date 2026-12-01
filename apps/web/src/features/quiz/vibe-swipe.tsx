import { AnimatePresence } from 'motion/react';
import { Heart, X } from 'lucide-react';
import { useEffect, useEffectEvent } from 'react';
import posts from 'virtual:vibe-posts';
import { useBrataraStore } from '@/features/bratara/store';
import { useMessages } from '@/features/i18n/use-messages';
import { quizMessages } from './messages';
import { SwipeCard, type SwipeDirection } from './swipe-card';

interface VibeSwipeProps {
  index: number;
  onDecide: (direction: SwipeDirection) => void;
}

/** Six synthetic posts: right (or →) likes the post's event, left (or ←) skips it. */
export function VibeSwipe({ index, onDecide }: VibeSwipeProps) {
  const m = useMessages(quizMessages).swipe;
  const post = posts[index];
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (useBrataraStore.getState().expanded) return;
    if (event.key === 'ArrowRight') onDecide(1);
    if (event.key === 'ArrowLeft') onDecide(-1);
  });

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-[18px]">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <span className="eyebrow">{m.eyebrow}</span>
        <h1 className="type-display type-h2">{m.title}</h1>
        <p className="text-sm text-fg-2">{m.sub}</p>
      </div>
      <div className="relative isolate aspect-[3/4] w-[min(100%,310px)]">
        {posts.slice(index + 1, index + 3).map((next, i) => (
          <div
            key={next.id}
            aria-hidden="true"
            className="absolute inset-0 rounded-[22px] border border-line-strong bg-surface-2"
            style={{
              transform: `translateY(${(i + 1) * 14}px) scale(${1 - (i + 1) * 0.05})`,
              zIndex: -i - 1,
            }}
          />
        ))}
        <AnimatePresence>
          {post && <SwipeCard key={post.id} post={post} index={index} onDecide={onDecide} />}
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-[18px]">
        <button
          type="button"
          aria-label={m.nope}
          onClick={() => {
            onDecide(-1);
          }}
          className="grid size-16 place-items-center rounded-full border border-line-strong bg-surface text-fg hover:bg-surface-3"
        >
          <X className="size-6" strokeWidth={2.4} />
        </button>
        <button
          type="button"
          aria-label={m.like}
          onClick={() => {
            onDecide(1);
          }}
          className="grid size-16 place-items-center rounded-full bg-accent text-on-accent hover:brightness-[1.06]"
        >
          <Heart className="size-[26px]" fill="currentColor" />
        </button>
      </div>
      <p className="text-[12.5px] text-fg-3">{m.keyboard}</p>
    </div>
  );
}
