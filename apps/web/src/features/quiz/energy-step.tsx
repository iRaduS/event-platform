import { energyAnswerSchema } from '@eps/contracts';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { useMessages } from '@/features/i18n/use-messages';
import { useProfileStore } from '@/features/profile/profile-store';
import { quizMessages } from './messages';
import { OptionCard } from './option-card';
import { ADVANCE_DELAY_MS, ANSWER_GRID } from './quiz-constants';
import { QuizQuestion } from './quiz-question';

/** Screen 1: how much energy. */
export function EnergyStep({ onDone }: { onDone: () => void }) {
  const copy = useMessages(quizMessages).energy;
  const energy = useProfileStore((s) => s.answers.energy);
  const setEnergy = useProfileStore((s) => s.setEnergy);
  return (
    <QuizQuestion eyebrow={copy.eyebrow} title={copy.title} sub={copy.sub}>
      <ToggleGroup
        type="single"
        value={energy ?? ''}
        aria-label={copy.title}
        onValueChange={(value) => {
          const parsed = energyAnswerSchema.safeParse(value);
          if (!parsed.success) return;
          setEnergy(parsed.data);
          setTimeout(onDone, ADVANCE_DELAY_MS);
        }}
        className={`${ANSWER_GRID} grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))]`}
      >
        {energyAnswerSchema.options.map((code) => (
          <OptionCard key={code} value={code} height="tall" {...copy.options[code]} />
        ))}
      </ToggleGroup>
    </QuizQuestion>
  );
}
