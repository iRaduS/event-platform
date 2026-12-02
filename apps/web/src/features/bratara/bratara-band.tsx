import type { PassportLevel } from '@eps/contracts';
import { cva } from 'class-variance-authority';
import { motion, useReducedMotionConfig } from 'motion/react';
import { levelColor } from '@/features/passport/level';
import { BandActivity } from './band-activity';
import { BandAvatarSlot } from './band-avatar-slot';
import { BandClasp } from './band-clasp';
import { BandCompact } from './band-compact';
import { BandTicket, type BandTicketLabel } from './band-ticket';
import type { BandContent } from './band-content';
import { BandWeave } from './band-weave';
import { MORPH_TRANSITION, type Viewport } from './layout';

/** Design sizes: compact 44/40 px tall, activity 56/44 px, phone/laptop. */
const bandVariants = cva('relative inline-flex max-w-full shrink-0 align-middle text-fg', {
  variants: {
    size: { compact: '', activity: '' },
    viewport: { phone: '', laptop: '' },
  },
  compoundVariants: [
    { size: 'compact', viewport: 'phone', className: 'h-11 w-[166px]' },
    { size: 'compact', viewport: 'laptop', className: 'h-10 w-[248px]' },
    { size: 'activity', viewport: 'phone', className: 'h-14 w-[358px]' },
    { size: 'activity', viewport: 'laptop', className: 'h-11 w-[460px]' },
  ],
});

const actionVariants = cva(
  'type-button shrink-0 rounded-full bg-accent px-3.5 py-1 text-xs leading-[1.1] text-on-accent',
  {
    variants: {
      viewport: {
        // A wide-tracked uppercase theme (Beach, Please!) would wrap the label onto three lines.
        phone: 'min-h-11 max-w-[136px] px-3 whitespace-normal tracking-[0.02em]!',
        laptop: 'min-h-8 whitespace-nowrap',
      },
    },
  },
);

export interface BrataraBandProps {
  viewport: Viewport;
  content: BandContent | undefined;
  level: PassportLevel;
  levelName: string;
  stamps: number;
  cart: number;
  brand: string;
  /** After a purchase the resting band shows the ticket instead of stamps and cart. */
  ticket?: BandTicketLabel;
  openLabel: string;
  onOpen?: () => void;
  /** Only the live band gets one, so it can morph into the laptop panel. */
  layoutId?: string;
  openButtonId?: string;
}

/** The Brățara: woven band, level stripe, Nova, one live activity and the brand clasp. */
export function BrataraBand(props: BrataraBandProps) {
  const { viewport, content, level, layoutId } = props;
  // Follows MotionConfig, so "Mod accesibil" fades the band as the OS setting does.
  const reduced = useReducedMotionConfig() ?? false;
  const size = content ? 'activity' : 'compact';
  const contentKey = content ? `${content.kind}:${size}` : size;

  return (
    <motion.div
      layout
      layoutId={layoutId}
      transition={{ layout: MORPH_TRANSITION }}
      data-bratara={content?.kind ?? (props.ticket ? 'ticket' : 'idle')}
      className={bandVariants({ size, viewport })}
    >
      <BandWeave stripe={levelColor(level)} />
      <motion.div
        layout
        key={contentKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={
          reduced ? { duration: 0.22 } : { duration: 0.3, delay: 0.12, layout: MORPH_TRANSITION }
        }
        className="relative flex size-full items-center gap-1.5 pl-1"
      >
        <button
          type="button"
          id={props.openButtonId}
          onClick={props.onOpen}
          aria-label={props.openLabel}
          aria-haspopup="dialog"
          className="flex min-w-0 flex-1 items-center gap-2 self-stretch rounded-xl pr-0.5 text-left"
        >
          <BandAvatarSlot content={content} level={level} />
          {content ? (
            <BandActivity viewport={viewport} content={content} />
          ) : props.ticket ? (
            <BandTicket {...props.ticket} />
          ) : (
            <BandCompact
              viewport={viewport}
              levelName={props.levelName}
              stamps={props.stamps}
              cart={props.cart}
            />
          )}
        </button>
        {content?.action && (
          <button
            type="button"
            onClick={content.action.run}
            className={actionVariants({ viewport })}
          >
            {content.action.label}
          </button>
        )}
        <BandClasp brand={props.brand} />
      </motion.div>
    </motion.div>
  );
}
