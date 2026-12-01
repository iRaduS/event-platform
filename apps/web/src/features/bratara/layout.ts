/** Laptop layout from this width up: the Brățara sits in the header and expands to a panel. */
export const LAPTOP_QUERY = '(min-width: 768px)';

export const PANEL_WIDTH_PX = 440;

/** Share of the screen the phone bottom sheet covers. */
export const PHONE_SHEET_HEIGHT = 0.85;

/** Shared by the band and the laptop panel, so one morphs into the other. */
export const BRATARA_LAYOUT_ID = 'bratara';

/** The design's morph: width and height over 0.48 s on cubic-bezier(.2, .8, .2, 1). */
export const MORPH_TRANSITION = { duration: 0.48, ease: [0.2, 0.8, 0.2, 1] } as const;

/** The band's open button, which takes focus back when the expanded view closes. */
export const BRATARA_OPEN_ID = 'bratara-open';

export type Viewport = 'phone' | 'laptop';
