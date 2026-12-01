import { GuideAvatar } from '@/features/guide/guide-avatar';
import { useMessages } from '@/features/i18n/use-messages';
import { levelColor } from '@/features/passport/level';
import { usePassport } from '@/features/passport/use-passport';
import { brataraMessages } from './messages';
import { useBrataraStore } from './store';

/** Nova's tab: her greeting and, while she works, her current step. The chat comes in S9b. */
export function NovaTab() {
  const m = useMessages(brataraMessages);
  const nova = useBrataraStore((s) => s.activities.find((a) => a.kind === 'nova'));
  const { data: passport } = usePassport();
  const state = nova?.avatarState ?? 'idle';

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label={m.nova.status(m.nova.states[state])}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4"
    >
      <div className="flex items-end gap-2.5">
        <GuideAvatar
          state={state}
          size={40}
          visor={levelColor(passport?.level ?? 1)}
          label={m.nova.status(m.nova.states[state])}
        />
        <p className="max-w-[86%] rounded-[18px_18px_18px_4px] bg-surface-3 px-3.5 py-3 text-[15px] leading-[1.45]">
          {m.nova.greeting}
        </p>
      </div>
      {nova && nova.kind !== 'hold' && (
        <div className="flex flex-col gap-1 rounded-2xl border border-line bg-surface-2 p-3.5">
          <span className="eyebrow">{nova.line1}</span>
          {nova.line2 && <span className="text-sm text-fg-2">{nova.line2}</span>}
        </div>
      )}
    </div>
  );
}
