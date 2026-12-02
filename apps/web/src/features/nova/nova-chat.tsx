import { WifiOff } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { GuideAvatar } from '@/features/guide/guide-avatar';
import type { GuideState } from '@/features/guide/guide-motion';
import { useMessages } from '@/features/i18n/use-messages';
import { levelColor } from '@/features/passport/level';
import { usePassport } from '@/features/passport/use-passport';
import { VoiceToggle } from '@/features/voice/voice-toggle';
import { moneyMessages } from '@/shared/money/messages';
import { novaMessages } from './messages';
import { NovaChips, NovaComposer } from './nova-composer';
import { useNovaStore } from './nova-store';
import { NovaTurn } from './nova-turn';

/** Nova's tab: greeting, the conversation (a polite live log), the demo chips, the composer. */
export function NovaChat({ avatarState }: { avatarState: GuideState }) {
  const m = useMessages(novaMessages);
  const money = useMessages(moneyMessages);
  const turns = useNovaStore((s) => s.turns);
  const offline = useNovaStore((s) => s.offline);
  const working = turns.at(-1)?.state === 'working';
  const { data: passport } = usePassport();
  const log = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [last?.answer, last?.steps.length, turns.length, offline]);

  return (
    <>
      <div
        ref={log}
        role="log"
        aria-live="polite"
        aria-label={m.log}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4"
      >
        <div className="flex items-end gap-2.5">
          <GuideAvatar state={avatarState} size={40} visor={levelColor(passport?.level ?? 1)} />
          <p className="max-w-[86%] rounded-[18px_18px_18px_4px] bg-surface-3 px-3.5 py-3 text-[15px] leading-[1.45]">
            {m.greeting}
          </p>
        </div>
        {turns.map((turn) => (
          <NovaTurn key={turn.id} turn={turn} />
        ))}
        {offline && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-[14px] border border-alert bg-surface-2 p-3.5"
          >
            <WifiOff aria-hidden="true" className="mt-px size-5 shrink-0 text-alert" />
            <div className="flex flex-col gap-1">
              <strong className="text-[15px]">{m.offline.title}</strong>
              <span className="text-[13.5px] leading-[1.45] text-fg-2">{m.offline.body}</span>
            </div>
          </div>
        )}
        {!working && <NovaChips />}
        <p className="flex flex-col gap-0.5 text-xs text-fg-3">
          <span>{m.noPay}</span>
          <span>{money.demoRate}</span>
        </p>
      </div>
      <VoiceToggle />
      <NovaComposer />
    </>
  );
}
