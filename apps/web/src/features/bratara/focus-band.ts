import { BRATARA_OPEN_ID } from './layout';

/**
 * Closing the expanded view returns focus to the band's open button. The band may still be
 * finishing its morph back, so focus waits a frame.
 */
export function returnFocusToBand(event: Event): void {
  event.preventDefault();
  requestAnimationFrame(() => {
    document.getElementById(BRATARA_OPEN_ID)?.focus();
  });
}
