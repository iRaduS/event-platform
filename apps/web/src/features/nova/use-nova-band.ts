import { Check } from 'lucide-react';
import { useBrataraStore } from '@/features/bratara/store';
import { useMessages } from '@/features/i18n/use-messages';
import { novaMessages } from './messages';

const NOVA_ID = 'nova';
const OFFLINE_ID = 'nova-offline';
const DONE_VISIBLE_MS = 5000;
const OFFLINE_VISIBLE_MS = 6000;

/** What Nova's turn looks like in the band: reading, each step, pointing, done or offline. */
export function useNovaBand() {
  const m = useMessages(novaMessages).band;
  const { push, dismiss } = useBrataraStore.getState();

  return {
    reading: (question: string) => {
      dismiss(OFFLINE_ID);
      push({
        id: NOVA_ID,
        kind: 'nova',
        line1: m.reading,
        line2: question,
        avatarState: 'thinking',
      });
    },
    step: (label: string, n: number) => {
      push({ id: NOVA_ID, kind: 'nova', line1: label, line2: m.step(n), avatarState: 'thinking' });
    },
    pointing: (text: string) => {
      push({
        id: NOVA_ID,
        kind: 'nova',
        line1: m.showing,
        line2: text,
        avatarState: 'pointing',
        avatarAway: true,
      });
    },
    done: (cartQty: number) => {
      push({
        id: NOVA_ID,
        kind: 'nova',
        icon: Check,
        line1: m.done,
        line2: cartQty > 0 ? m.inCart(cartQty) : m.answer,
        avatarState: 'celebrating',
        visibleForMs: DONE_VISIBLE_MS,
      });
    },
    offline: () => {
      dismiss(NOVA_ID);
      push({
        id: OFFLINE_ID,
        kind: 'offline',
        line1: m.offline,
        line2: m.offlineLine2,
        visibleForMs: OFFLINE_VISIBLE_MS,
      });
    },
  };
}
