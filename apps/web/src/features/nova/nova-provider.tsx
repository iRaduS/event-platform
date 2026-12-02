import type { AgentStreamEvent, AgentStreamRequest, GenerationMode } from '@eps/contracts';
import { type ReactNode, useEffect, useRef } from 'react';
import { useBrataraStore } from '@/features/bratara/store';
import { useCartStore } from '@/features/cart/cart-store';
import { useLocale } from '@/features/i18n/locale-store';
import { stopSpeaking } from '@/features/voice/speaker';
import { readAnswer, useStopVoiceOnClose } from '@/features/voice/use-voice-lifecycle';
import { streamAgent } from './agent-stream';
import { NovaContext } from './nova-context';
import { historyOf, useNovaStore } from './nova-store';
import { useSpotlightStore } from './spotlight-store';
import { useNovaBand } from './use-nova-band';
import { useToolExecutor } from './use-tool-executor';

/** A spotlight left on after the answer fades by itself after this long. */
const SPOTLIGHT_LINGER_MS = 8000;

function requestContext(): AgentStreamRequest['context'] {
  const route = window.location.pathname;
  const eventId = /^\/e\/([^/]+)/.exec(route)?.[1];
  return { route, eventId, cartCount: useCartStore.getState().line?.qty ?? 0 };
}

/**
 * Runs Nova's turns above the routes, so a turn survives the navigation it causes (open_event).
 * Steps and text go to the tab, UI tools run one after another, the band mirrors the turn.
 */
export function NovaProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const runTool = useToolExecutor();
  const band = useNovaBand();
  const turn = useRef<AbortController | null>(null);
  useStopVoiceOnClose();

  useEffect(
    () => () => {
      turn.current?.abort();
    },
    [],
  );

  const ask = (question: string) => {
    turn.current?.abort();
    stopSpeaking();
    const controller = new AbortController();
    turn.current = controller;
    const nova = useNovaStore.getState();
    const id = crypto.randomUUID();
    const history = historyOf(nova.turns);
    nova.begin(id, question);
    band.reading(question);

    let tools = Promise.resolve();
    let cartQty = 0;
    let steps = 0;
    let mode: GenerationMode | undefined;
    let leftTab = false;

    const onEvent = (event: AgentStreamEvent) => {
      if (event.type === 'step') {
        useNovaStore.getState().step(id, event.data);
        if (event.data.status === 'running') band.step(event.data.label, (steps += 1));
      } else if (event.type === 'text') {
        useNovaStore.getState().write(id, event.data.delta);
      } else if (event.type === 'done') {
        mode = event.data.mode;
      } else {
        // The page has to be visible for Nova to point at it.
        if (!leftTab) useBrataraStore.getState().close();
        leftTab = true;
        const call = event.data;
        tools = tools.then(async () => {
          if (call.tool === 'spotlight') band.pointing(call.args.text);
          const outcome = await runTool(call, controller.signal);
          cartQty += outcome.cartQty ?? 0;
        });
      }
    };

    const request = { message: question, locale, context: requestContext(), history };
    void streamAgent(request, controller.signal, onEvent)
      .then(async () => {
        await tools;
        if (controller.signal.aborted) return;
        useNovaStore.getState().finish(id, mode);
        band.done(cartQty);
        readAnswer(useNovaStore.getState().turns.find((t) => t.id === id)?.answer ?? '', locale);
        const shown = useSpotlightStore.getState().current;
        setTimeout(() => {
          if (useSpotlightStore.getState().current === shown) useSpotlightStore.getState().clear();
        }, SPOTLIGHT_LINGER_MS);
      })
      .catch(() => {
        if (controller.signal.aborted) {
          useNovaStore.getState().finish(id, undefined);
          return;
        }
        useNovaStore.getState().fail(id);
        useSpotlightStore.getState().clear();
        band.offline();
      });
  };

  return <NovaContext value={{ ask }}>{children}</NovaContext>;
}
