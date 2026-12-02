export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const RING_PAD = 6;
const EDGE = 12;
const BUBBLE_MAX_WIDTH = 340;
const BUBBLE_ROOM = 170;
/** About half the bubble's height: avatar row, two lines of text and the close button. */
const BUBBLE_HALF_HEIGHT = 70;

export function sameBox(a: Box | null, b: Box): boolean {
  return (
    a !== null &&
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height
  );
}

/** The ring around the target, kept under the header and inside the viewport. */
export function ringBox(target: Box, vw: number, vh: number, headerBottom: number): Box {
  const top = Math.max(headerBottom + EDGE / 2, target.top - RING_PAD);
  const left = Math.max(EDGE / 2, target.left - RING_PAD);
  const bottom = Math.min(vh - EDGE, target.top + target.height + RING_PAD);
  const right = Math.min(vw - EDGE / 2, target.left + target.width + RING_PAD);
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export interface BubblePlacement {
  left: number;
  width: number;
  /** One of the two is set: under the ring, or above it. */
  top?: number;
  bottom?: number;
  /** The avatar faces left when the target sits left of it. */
  faceLeft: boolean;
}

/** Nova's bubble: under the ring if there is room, else above it, else at the screen's foot. */
export function bubblePlacement(ring: Box, vw: number, vh: number): BubblePlacement {
  const width = Math.min(BUBBLE_MAX_WIDTH, vw - 2 * EDGE);
  const left = Math.min(Math.max(EDGE, ring.left), vw - width - EDGE);
  const faceLeft = ring.left + ring.width / 2 < left;
  const below = ring.top + ring.height + EDGE;
  if (vh - below > BUBBLE_ROOM) return { left, width, top: below, faceLeft };
  if (ring.top > BUBBLE_ROOM) return { left, width, bottom: vh - ring.top + EDGE, faceLeft };
  return { left, width, bottom: EDGE * 2, faceLeft };
}

export type ScreenHalf = 'top' | 'bottom';

/** The half of the screen Nova's bubble sits in, so a toast can take the other one. */
export function bubbleHalf(bubble: BubblePlacement, vh: number): ScreenHalf {
  const middle =
    bubble.top !== undefined
      ? bubble.top + BUBBLE_HALF_HEIGHT
      : vh - (bubble.bottom ?? 0) - BUBBLE_HALF_HEIGHT;
  return middle > vh / 2 ? 'bottom' : 'top';
}
