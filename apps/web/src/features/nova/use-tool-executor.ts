import { AGENT_STATIC_TARGETS, type UiToolArgs, type UiToolCall } from '@eps/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useCartStore } from '@/features/cart/cart-store';
import { eventsQuery } from '@/features/catalog/use-events';
import { useMessages } from '@/features/i18n/use-messages';
import { useLocale } from '@/features/i18n/locale-store';
import { formatRonAmount, ronTimes } from '@/shared/money/ron';
import { findNovaTarget } from '@/shared/nova-target';
import { scrollIntoViewGently } from '@/shared/scroll-into-view';
import { novaMessages } from './messages';
import { useSpotlightStore } from './spotlight-store';

/** How long a target may take to appear (e.g. after open_event), and how long a spotlight stays. */
const FIND_TIMEOUT_MS = 4000;
const SPOTLIGHT_DWELL_MS = 1800;

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** Skeletons carry aria-busy; while one is on the page, a section can still push the target away. */
function pageSettled(): true | null {
  return document.querySelector('main [aria-busy="true"]') ? null : true;
}

async function waitFor<T>(find: () => T | null, signal: AbortSignal): Promise<T | null> {
  const until = Date.now() + FIND_TIMEOUT_MS;
  for (;;) {
    const found = find();
    if (found || signal.aborted || Date.now() > until) return found;
    await sleep(100, signal);
  }
}

export interface ToolOutcome {
  /** Tickets this call put in the cart. */
  cartQty?: number;
}

/** Runs Nova's UI tools on the client. None of them pays: paying always takes a human click. */
export function useToolExecutor() {
  const m = useMessages(novaMessages).cart;
  const locale = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { show, clear } = useSpotlightStore.getState();

  const goToEvent = async (eventId: string) => {
    if (window.location.pathname !== `/e/${eventId}`) await navigate(`/e/${eventId}`);
  };

  const scrollTo = async (sectionId: string, signal: AbortSignal) => {
    const section = await waitFor(() => document.getElementById(sectionId), signal);
    if (section) scrollIntoViewGently(section);
  };

  const spotlight = async ({ targetId, text }: UiToolArgs<'spotlight'>, signal: AbortSignal) => {
    const element = await waitFor(() => findNovaTarget(targetId), signal);
    if (!element || signal.aborted) return;
    await waitFor(pageSettled, signal);
    scrollIntoViewGently(element, 'center');
    show({ targetId, text, element });
    await sleep(SPOTLIGHT_DWELL_MS, signal);
  };

  const addToCart = async ({ tierId, qty }: UiToolArgs<'add_to_cart'>): Promise<ToolOutcome> => {
    const { items } = await queryClient.query(eventsQuery);
    const event = items.find((e) => e.tiers.some((t) => t.id === tierId));
    const tier = event?.tiers.find((t) => t.id === tierId);
    if (!event || !tier) return {};
    const cart = useCartStore.getState();
    const previous = cart.line;
    cart.set({ eventId: event.id, tierId, qty });
    toast.success(m.added(qty, tier.name), {
      // Opposite Nova's bubble, so both stay readable while she is still pointing.
      position: useSpotlightStore.getState().bubbleHalf === 'bottom' ? 'top-center' : undefined,
      description: m.detail(formatRonAmount(ronTimes(tier.totalCents, qty), locale)),
      action: { label: m.checkout, onClick: () => void navigate('/checkout') },
      cancel: {
        label: m.undo,
        onClick: () => {
          if (previous) useCartStore.getState().set(previous);
          else useCartStore.getState().clear();
        },
      },
    });
    return { cartQty: qty };
  };

  return async (call: UiToolCall, signal: AbortSignal): Promise<ToolOutcome> => {
    if (signal.aborted) return {};
    switch (call.tool) {
      case 'spotlight':
        await spotlight(call.args, signal);
        return {};
      case 'scroll_to':
        await scrollTo(call.args.sectionId, signal);
        return {};
      case 'open_event':
        clear();
        await goToEvent(call.args.eventId);
        return {};
      case 'add_to_cart':
        return addToCart(call.args);
      case 'show_weather_plan':
        clear();
        await goToEvent(call.args.eventId);
        await scrollTo(AGENT_STATIC_TARGETS.weatherPlan, signal);
        return {};
    }
  };
}
