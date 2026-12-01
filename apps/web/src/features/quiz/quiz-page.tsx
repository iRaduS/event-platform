import { useState } from 'react';
import { useNavigate } from 'react-router';
import posts from 'virtual:vibe-posts';
import { useMessages } from '@/features/i18n/use-messages';
import { useRecordInteraction } from '@/features/profile/profile-api';
import { useProfileStore } from '@/features/profile/profile-store';
import { EnergyStep } from './energy-step';
import { GroupStep } from './group-step';
import { quizMessages } from './messages';
import { QuizHeader } from './quiz-header';
import { SoundStep } from './sound-step';
import type { SwipeDirection } from './swipe-card';
import { useFinishQuiz } from './use-finish-quiz';
import { VibeSwipe } from './vibe-swipe';

const SWIPE_STEP = 3;

/** `/quiz`: energy, crew, sound (each skippable), then the vibe swipe. */
export function QuizPage() {
  const m = useMessages(quizMessages);
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [swiped, setSwiped] = useState(0);
  const like = useProfileStore((s) => s.like);
  const recordInteraction = useRecordInteraction();
  const finish = useFinishQuiz();
  const next = () => {
    setStep((s) => s + 1);
  };

  const decide = (direction: SwipeDirection) => {
    const post = posts[swiped];
    if (!post) return;
    if (direction === 1) like(post.eventId);
    recordInteraction.mutate({ itemId: post.eventId, kind: direction === 1 ? 'like' : 'skip' });
    if (swiped + 1 >= posts.length) finish();
    else setSwiped(swiped + 1);
  };

  const onBack = () => {
    if (step === 0) void navigate('/');
    else setStep(step - 1);
  };

  const swiping = step === SWIPE_STEP;
  return (
    <section className="mx-auto flex w-full max-w-[980px] flex-col gap-[26px] px-5 pt-5 pb-14 md:px-16">
      <QuizHeader
        label={swiping ? m.swipe.count(swiped + 1, posts.length) : m.stepOf(step + 1)}
        step={swiping ? undefined : step + 1}
        onBack={onBack}
        onSkip={swiping ? finish : next}
      />
      {step === 0 && <EnergyStep onDone={next} />}
      {step === 1 && <GroupStep onDone={next} />}
      {step === 2 && <SoundStep onDone={next} />}
      {swiping && <VibeSwipe index={swiped} onDecide={decide} />}
    </section>
  );
}
