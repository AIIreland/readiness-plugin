import type { RefObject } from 'react';
import type { Choice, Question } from '@ai-ireland/contracts';
import { QuestionArt } from './question-art';
import { StepHeading } from './step-heading';

export function QuestionStep({
  question,
  value,
  busy,
  heading,
  onAnswer,
}: {
  question: Question;
  value: Choice | undefined;
  busy: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
  onAnswer: (value: Choice) => void;
}): React.JSX.Element {
  const choices = question.options.filter(
    (option) => option.value !== 'unknown' && option.value !== 'skip',
  );
  const unknown = question.options.find((option) => option.value === 'unknown');
  return (
    <>
      <StepHeading
        title={question.title}
        heading={heading}
        art={<QuestionArt dimension={question.id} />}
      />
      <div className="choices">
        {choices.map((option) => (
          <button
            key={option.value}
            disabled={busy}
            className={
              value === option.value ? 'answer-option selected' : 'answer-option secondary'
            }
            aria-pressed={value === option.value}
            onClick={() => {
              onAnswer(option.value);
            }}
          >
            <span className="choice-label">{option.label}</span>
            <span className="choice-indicator" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" focusable="false">
                <path d={value === option.value ? 'm4 8 3 3 5-6' : 'm6 3 5 5-5 5'} />
              </svg>
            </span>
          </button>
        ))}
      </div>
      {unknown && (
        <div className="choice-alternatives">
          <button
            className="text-button"
            disabled={busy}
            aria-pressed={value === 'unknown'}
            onClick={() => {
              onAnswer('unknown');
            }}
          >
            {unknown.label}
          </button>
        </div>
      )}
    </>
  );
}
