import { useId, useState } from 'react';
import type { Question } from '@ai-ireland/contracts';
import { Feedback } from './feedback';
import type { FeedbackState } from './feedback';
import { GhostButton, UiIcon } from './icons';

export function AssessmentToolbar({
  busy,
  privacyBusy,
  feedback,
  question,
  onBack,
  onHome,
  onEdit,
  onSkip,
  onPrivacy,
  homeLabel = 'Change assessment',
}: {
  busy: boolean;
  privacyBusy: boolean;
  feedback: FeedbackState | null;
  question?: Question | undefined;
  onBack?: (() => void) | undefined;
  onHome?: (() => void) | undefined;
  onEdit?: (() => void) | undefined;
  onSkip?: (() => void) | undefined;
  onPrivacy: () => void;
  homeLabel?: string;
}): React.JSX.Element {
  const [helpOpen, setHelpOpen] = useState(false);
  const id = useId();
  return (
    <div className="assessment-toolbar">
      <nav aria-label="Assessment navigation" className="assessment-navigation">
        {onBack && <GhostButton icon="back" label="Back" disabled={busy} onClick={onBack} />}
        {onEdit && (
          <GhostButton
            icon="edit"
            label="Review and edit answers"
            disabled={busy}
            onClick={onEdit}
          />
        )}
        {onHome && <GhostButton icon="home" label={homeLabel} disabled={busy} onClick={onHome} />}
        <span className="toolbar-space" aria-hidden="true" />
        {question && (
          <button
            className="ghost-icon"
            aria-label="Need a hint?"
            title="Need a hint?"
            aria-expanded={helpOpen}
            aria-controls={id}
            disabled={busy}
            onClick={() => {
              setHelpOpen((current) => !current);
            }}
          >
            <UiIcon name="help" />
          </button>
        )}
        {onSkip && (
          <GhostButton icon="skip" label="Skip this question" disabled={busy} onClick={onSkip} />
        )}
        <GhostButton icon="privacy" label="Privacy & my data" disabled={busy} onClick={onPrivacy} />
      </nav>
      {privacyBusy && (
        <span className="sr-only" role="status">
          Opening privacy information…
        </span>
      )}
      {question && (
        <aside id={id} className="toolbar-help" aria-label="Question guidance" hidden={!helpOpen}>
          <p>{question.help}</p>
          {typeof question.example === 'string' && question.example !== '' && (
            <p>{question.example}</p>
          )}
          {typeof question.followUp === 'string' && question.followUp !== '' && (
            <p>{question.followUp}</p>
          )}
        </aside>
      )}
      <Feedback action="privacy" state={feedback} />
    </div>
  );
}
