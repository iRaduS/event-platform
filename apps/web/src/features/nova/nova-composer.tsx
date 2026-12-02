import { NOVA_DEMO_PROMPT_IDS, NOVA_DEMO_PROMPTS } from '@eps/contracts';
import { ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { novaMessages } from './messages';
import { useNova } from './nova-context';

/** The three demo questions, as chips the scripted traces answer even without a key. */
export function NovaChips() {
  const m = useMessages(novaMessages);
  const locale = useLocale();
  const { ask } = useNova();
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[12.5px] text-fg-3">{m.try}</span>
      <div className="flex flex-wrap gap-2">
        {NOVA_DEMO_PROMPT_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              ask(NOVA_DEMO_PROMPTS[id][locale]);
            }}
            className="min-h-11 rounded-full border border-line-strong px-4 text-left text-sm font-semibold text-fg hover:border-accent"
          >
            {NOVA_DEMO_PROMPTS[id][locale]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A text field and a send button; sending while Nova works replaces her current turn. */
export function NovaComposer() {
  const m = useMessages(novaMessages);
  const { ask } = useNova();
  const [draft, setDraft] = useState('');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const question = draft.trim();
        if (!question) return;
        ask(question);
        setDraft('');
      }}
      className="flex items-center gap-1.5 border-t border-line bg-surface px-3 py-2.5"
    >
      <input
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
        }}
        maxLength={1000}
        aria-label={m.input}
        placeholder={m.placeholder}
        enterKeyHint="send"
        className="min-h-12 min-w-0 flex-1 rounded-full border border-line-strong bg-surface-2 px-4 text-base text-fg placeholder:text-fg-3"
      />
      <Button type="submit" size="icon" aria-label={m.send} className="size-12">
        <ArrowUp aria-hidden="true" strokeWidth={2.4} />
      </Button>
    </form>
  );
}
