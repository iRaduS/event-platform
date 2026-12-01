import { motion, type PanInfo, useMotionValue, useTransform } from 'motion/react';
import type { VibePost } from 'virtual:vibe-posts';
import { useMessages } from '@/features/i18n/use-messages';
import { BUILTIN_THEMES, isBuiltinThemeId } from '@/features/theme/builtin-themes';
import { ThemeScope } from '@/features/theme/theme-scope';
import { quizMessages } from './messages';

/** Drag distance that counts as a decision (design: 90 px). */
const DECIDE_PX = 90;

export type SwipeDirection = 1 | -1;

/** Light spots in the brand's image tokens, placed differently per card. */
const SPOTS = [
  ['30% 30%', '70% 80%'],
  ['40% 40%', '75% 20%'],
  ['60% 30%', '20% 80%'],
] as const;

interface SwipeCardProps {
  post: VibePost;
  index: number;
  onDecide: (direction: SwipeDirection) => void;
}

/** The top card of the deck: a synthetic post in its brand's theme, labelled demo. */
export function SwipeCard({ post, index, onDecide }: SwipeCardProps) {
  const m = useMessages(quizMessages).swipe;
  const x = useMotionValue(0);
  const rotate = useTransform(x, (v) => v / 18);
  const likeOpacity = useTransform(x, [0, DECIDE_PX], [0, 1]);
  const nopeOpacity = useTransform(x, [-DECIDE_PX, 0], [1, 0]);
  const theme = isBuiltinThemeId(post.brand) ? BUILTIN_THEMES[post.brand] : BUILTIN_THEMES.platform;
  const [a, b] = SPOTS[index % SPOTS.length] ?? SPOTS[0];

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > DECIDE_PX) onDecide(1);
    else if (info.offset.x < -DECIDE_PX) onDecide(-1);
  };

  return (
    <motion.div
      drag="x"
      dragSnapToOrigin
      onDragEnd={onDragEnd}
      style={{ x, rotate }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
    >
      <ThemeScope
        theme={theme}
        className="relative size-full overflow-hidden rounded-[22px] border border-line-strong text-white"
        style={{
          background: `radial-gradient(circle at ${a}, var(--img-1), transparent 60%), radial-gradient(circle at ${b}, var(--img-2), transparent 60%), #0a0a0a`,
        }}
      >
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.35),transparent_30%,transparent_50%,rgba(0,0,0,.85))]" />
        <div className="absolute inset-x-3.5 top-3.5 flex items-center gap-2">
          <span className="size-[30px] rounded-full border border-white/50 bg-white/20" />
          <span className="text-[13px] font-bold">{theme.name}</span>
          <span className="ml-auto rounded-[4px] bg-white px-1.5 py-[3px] font-mono text-[10px] tracking-[0.14em] text-black">
            {m.demo}
          </span>
        </div>
        <span className="absolute inset-x-3.5 top-1/2 -translate-y-1/2 text-center font-mono text-[10.5px] text-white/85">
          {m.clip(post.eventName)}
        </span>
        <motion.span
          aria-hidden="true"
          style={{ opacity: likeOpacity }}
          className="absolute top-16 left-[18px] -rotate-12 rounded-lg bg-accent px-2.5 py-1 text-[22px] font-extrabold tracking-[0.06em] text-on-accent"
        >
          {m.likeStamp}
        </motion.span>
        <motion.span
          aria-hidden="true"
          style={{ opacity: nopeOpacity }}
          className="absolute top-16 right-[18px] rotate-12 rounded-lg bg-white px-2.5 py-1 text-[22px] font-extrabold tracking-[0.06em] text-black"
        >
          {m.nopeStamp}
        </motion.span>
        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-2">
          <span className="text-lg leading-tight font-bold">{post.caption}</span>
          <span className="self-start rounded-full border border-white/60 px-2.5 py-1 text-xs font-bold">
            {post.hashtag}
          </span>
        </div>
      </ThemeScope>
    </motion.div>
  );
}
