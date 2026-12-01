import type { ReactNode } from 'react';

interface QuizQuestionProps {
  eyebrow: string;
  title: string;
  sub: string;
  children: ReactNode;
}

/** One question per screen: its heading, then the answers passed as children. */
export function QuizQuestion({ eyebrow, title, sub, children }: QuizQuestionProps) {
  return (
    <div className="flex flex-col gap-[26px]">
      <div className="flex flex-col gap-2.5">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="type-display type-h2">{title}</h1>
        <p className="text-[15px] text-fg-2">{sub}</p>
      </div>
      {children}
    </div>
  );
}
