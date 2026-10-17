import type { RefObject } from 'react';
import { Feedback, PendingLabel } from './feedback';
import type { FeedbackState } from './feedback';
import { QuestionArt } from './question-art';
import { StepHeading } from './step-heading';

export function TaskStep({
  embedded,
  value,
  busy,
  heading,
  onChange,
  onFinish,
  pending,
  feedback,
}: {
  embedded: boolean;
  pending: boolean;
  feedback: FeedbackState | null;
  value: string;
  busy: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
  onChange: (value: string) => void;
  onFinish: () => void;
}): React.JSX.Element {
  return (
    <>
      <StepHeading
        title="What would you like AI to help with?"
        heading={heading}
        art={<QuestionArt dimension="prompting" />}
      />
      {embedded ? (
        <div className="conversation-note">
          <p>Tell ChatGPT one task you’d like help with, or get your plan now.</p>
        </div>
      ) : (
        <div className="task-field">
          <label htmlFor="pain">Your task (optional)</label>
          <textarea
            id="pain"
            disabled={busy}
            value={value}
            maxLength={600}
            aria-describedby="task-privacy"
            placeholder="For example, drafting a weekly update using public information."
            onChange={(event) => {
              onChange(event.target.value);
            }}
          />
        </div>
      )}
      <p id="task-privacy" className="muted privacy-note">
        Use public examples, without personal or confidential details. Finishing saves your full
        answers and plan, even as a guest. Delete them in Privacy &amp; my data.
      </p>
      <button className="finish-button" disabled={busy} onClick={onFinish}>
        <PendingLabel busy={pending} label="See my action plan" pending="Preparing your plan…" />
        <span aria-hidden="true">→</span>
      </button>
      <Feedback action="finish" state={feedback} />
    </>
  );
}
