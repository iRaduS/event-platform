import type { BrataraTab } from './activity';
import { LAPTOP_QUERY, PANEL_WIDTH_PX, PHONE_SHEET_HEIGHT } from './layout';
import { useBrataraStore } from './store';

const AUTO_EXPAND_GAP_MS = 20_000;
const PANEL_TOP_PX = 80;

/** Where the expanded Brățara would land, in viewport pixels. */
function expandedRect(): DOMRect {
  const { innerWidth: width, innerHeight: height } = window;
  if (window.matchMedia(LAPTOP_QUERY).matches) {
    const panelHeight = Math.min(640, height - 100);
    return new DOMRect((width - PANEL_WIDTH_PX) / 2, PANEL_TOP_PX, PANEL_WIDTH_PX, panelHeight);
  }
  const sheetHeight = height * PHONE_SHEET_HEIGHT;
  return new DOMRect(0, height - sheetHeight, width, sheetHeight);
}

function intersects(a: DOMRect, b: DOMRect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Primary buttons of the page itself (not of the Brățara) that are on screen. */
function coversPrimaryButton(): boolean {
  const target = expandedRect();
  const buttons = document.querySelectorAll('main [data-slot="button"][data-variant="primary"]');
  return Array.from(buttons).some((button) => {
    const rect = button.getBoundingClientRect();
    return rect.width > 0 && intersects(rect, target);
  });
}

/**
 * Opens the Brățara on its own, at most once every 20 s, never over a primary button and
 * never at checkout. Returns whether it opened.
 */
export function requestAutoExpand(tab: BrataraTab, now = Date.now()): boolean {
  const state = useBrataraStore.getState();
  if (state.expanded || state.mode === 'timer-only') return false;
  if (now - state.lastAutoExpandAt < AUTO_EXPAND_GAP_MS) return false;
  if (coversPrimaryButton()) return false;
  state.markAutoExpanded(now);
  state.open(tab);
  return true;
}
