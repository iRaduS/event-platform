const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/** The red, green and blue channels of a #rrggbb colour, 0 to 255; null for anything else. */
export function hexChannels(color: string): [number, number, number] | null {
  const match = HEX.exec(color);
  if (!match) return null;
  const [r = 0, g = 0, b = 0] = match.slice(1).map((hex) => parseInt(hex, 16));
  return [r, g, b];
}

/** WCAG relative luminance of a #rrggbb colour; anything else counts as black. */
export function luminance(color: string): number {
  const channels = hexChannels(color);
  if (!channels) return 0;
  const [r = 0, g = 0, b = 0] = channels.map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #rrggbb colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

const BLACK = '#000000';
const WHITE = '#FFFFFF';

/** Black or white, whichever reads better on `background`, with its contrast ratio. */
export function readableOn(background: string): { color: string; ratio: number } {
  const onBlack = contrastRatio(background, BLACK);
  const onWhite = contrastRatio(background, WHITE);
  return onBlack >= onWhite ? { color: BLACK, ratio: onBlack } : { color: WHITE, ratio: onWhite };
}
