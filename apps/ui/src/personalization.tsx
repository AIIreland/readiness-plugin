import { Feedback, PendingLabel } from './feedback';
import type { FeedbackState } from './feedback';
import type { Personalization } from '@ai-ireland/contracts';

export function PersonalizationNotice({
  context,
  busy,
  onClear,
  pending,
  feedback,
}: {
  context: Personalization;
  pending: boolean;
  feedback: FeedbackState | null;
  busy: boolean;
  onClear: () => void;
}): React.JSX.Element {
  return (
    <aside className="personalization-notice" aria-label="Assessment personalisation">
      <details>
        <summary>Personalised for you</summary>
        <p>Your confirmed context shapes the examples. Your answers determine readiness.</p>
        <dl>
          {typeof context.role === 'string' && context.role !== '' && (
            <>
              <dt>Role</dt>
              <dd>{context.role}</dd>
            </>
          )}
          {typeof context.industry === 'string' && context.industry !== '' && (
            <>
              <dt>Industry</dt>
              <dd>{context.industry}</dd>
            </>
          )}
          {context.companySize !== undefined && (
            <>
              <dt>Team size</dt>
              <dd>{context.companySize}</dd>
            </>
          )}
          {context.tools && (
            <>
              <dt>Tools to discuss</dt>
              <dd>{context.tools.join(', ')}</dd>
            </>
          )}
          {typeof context.goal === 'string' && context.goal !== '' && (
            <>
              <dt>Goal</dt>
              <dd>{context.goal}</dd>
            </>
          )}
          {context.workflow !== undefined && (
            <>
              <dt>Workflow</dt>
              <dd>{context.workflow.replaceAll('_', ' ')}</dd>
            </>
          )}
          {context.explanationStyle !== undefined && (
            <>
              <dt>Explanation style</dt>
              <dd>{context.explanationStyle}</dd>
            </>
          )}
        </dl>
        <p>Ask ChatGPT to change these details. Check workplace permission before using a tool.</p>
        <button className="text-button" disabled={busy} onClick={onClear}>
          <PendingLabel busy={pending} label="Use general questions" pending="Updating examples…" />
        </button>
        <Feedback action="context" state={feedback} />
      </details>
    </aside>
  );
}
