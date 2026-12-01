import { soundAnswerSchema, type SoundAnswer } from '@eps/contracts';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { useMessages } from '@/features/i18n/use-messages';
import { useProfileStore } from '@/features/profile/profile-store';
import { quizMessages } from './messages';
import { OptionCard } from './option-card';
import { ANSWER_GRID } from './quiz-constants';
import { QuizQuestion } from './quiz-question';

/** Screen 3: any number of sounds, then continue. */
export function SoundStep({ onDone }: { onDone: () => void }) {
  const m = useMessages(quizMessages);
  const copy = m.sound;
  const sounds = useProfileStore((s) => s.answers.sound);
  const toggleSound = useProfileStore((s) => s.toggleSound);
  const onValueChange = (next: string[]) => {
    const changed = soundAnswerSchema.options.find(
      (code) => next.includes(code) !== sounds.includes(code),
    );
    if (changed) toggleSound(changed);
  };
  return (
    <QuizQuestion eyebrow={copy.eyebrow} title={copy.title} sub={copy.sub}>
      <ToggleGroup
        type="multiple"
        value={sounds satisfies SoundAnswer[]}
        aria-label={copy.title}
        onValueChange={onValueChange}
        className={`${ANSWER_GRID} grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))]`}
      >
        {soundAnswerSchema.options.map((code) => (
          <OptionCard key={code} value={code} height="short" {...copy.options[code]} />
        ))}
      </ToggleGroup>
      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" onClick={onDone}>
          {m.next}
          <ArrowRight data-icon="inline-end" strokeWidth={2.4} />
        </Button>
        <span aria-live="polite" className="text-sm text-fg-2">
          {m.soundsNote(sounds.length)}
        </span>
      </div>
    </QuizQuestion>
  );
}
