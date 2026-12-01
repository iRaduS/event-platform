import { groupAnswerSchema } from '@eps/contracts';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { useMessages } from '@/features/i18n/use-messages';
import { useProfileStore } from '@/features/profile/profile-store';
import { quizMessages } from './messages';
import { OptionCard } from './option-card';
import { ADVANCE_DELAY_MS, ANSWER_GRID } from './quiz-constants';
import { QuizQuestion } from './quiz-question';

/** Screen 2: who you come with. */
export function GroupStep({ onDone }: { onDone: () => void }) {
  const copy = useMessages(quizMessages).group;
  const group = useProfileStore((s) => s.answers.group);
  const setGroup = useProfileStore((s) => s.setGroup);
  return (
    <QuizQuestion eyebrow={copy.eyebrow} title={copy.title} sub={copy.sub}>
      <ToggleGroup
        type="single"
        value={group ?? ''}
        aria-label={copy.title}
        onValueChange={(value) => {
          const parsed = groupAnswerSchema.safeParse(value);
          if (!parsed.success) return;
          setGroup(parsed.data);
          setTimeout(onDone, ADVANCE_DELAY_MS);
        }}
        className={`${ANSWER_GRID} grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))]`}
      >
        {groupAnswerSchema.options.map((code) => (
          <OptionCard key={code} value={code} height="medium" {...copy.options[code]} />
        ))}
      </ToggleGroup>
    </QuizQuestion>
  );
}
