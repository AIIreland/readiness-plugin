import type { RefObject } from 'react';
import type { AccountView } from '@ai-ireland/contracts';
import { PlanPanel, StageMeaning } from './plan-panel';
import { Feedback, PendingLabel } from './feedback';
import type { ActionName, FeedbackState } from './feedback';
import { StepHeading } from './step-heading';
import { QuestionArt } from './question-art';

const receipts = {
  saved: {
    title: 'Assessment saved',
    message: 'Your full answers and action plan have been saved.',
  },
  assessment_deleted: {
    title: 'Assessment deleted',
    message: 'Your saved answers and plan have been removed.',
  },
  account_deletion_pending: {
    title: 'Account deletion is in progress',
    message:
      'Your saved assessments and preferences have been removed. You have been signed out. We’re finishing deletion of your AI Ireland sign-in profile automatically.',
  },
  account_deleted: {
    title: 'AI Ireland account data deleted',
    message:
      'Your saved assessments, preferences and AI Ireland sign-in profile have been removed. You have been signed out.',
  },
};

interface AccountProps {
  view: AccountView;
  openingId: string | undefined;
  pending: ActionName | null;
  feedback: FeedbackState | null;
  heading: RefObject<HTMLHeadingElement | null>;
  busy: boolean;
  onOpen: (id: string) => void;
  onHistory: () => void;
  onStart: () => void;
  compact: boolean;
  embedded: boolean;
  onToggle: () => void;
}
export function AccountScreen(props: AccountProps): React.JSX.Element {
  const { view, busy, onHistory, onStart, pending, feedback } = props;
  return (
    <>
      <AccountContent {...props} />
      <div className="actions">
        {(view.screen === 'saved' ||
          (view.screen === 'receipt' && !view.action.startsWith('account_delet'))) && (
          <button disabled={busy} onClick={onHistory}>
            <PendingLabel
              busy={pending === 'history'}
              label="My saved assessments"
              pending="Loading…"
            />
          </button>
        )}
        <button
          className={
            view.screen === 'history' ||
            (view.screen === 'receipt' && view.action.startsWith('account_delet'))
              ? undefined
              : 'secondary'
          }
          disabled={busy}
          onClick={onStart}
        >
          Start an assessment
        </button>
      </div>
      <Feedback action="history" state={feedback} />
    </>
  );
}

function HistoryContent({
  view,
  heading,
  busy,
  onOpen,
  pending,
  feedback,
  openingId,
}: Omit<AccountProps, 'view'> & {
  view: Extract<AccountView, { screen: 'history' }>;
}): React.JSX.Element {
  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        Your saved assessments
      </h1>
      {view.assessments.length > 0 ? (
        <ul className="saved-list">
          {view.assessments.map((record) => (
            <li key={record.id}>
              <button
                className="secondary saved-choice"
                disabled={busy}
                onClick={() => {
                  onOpen(record.id);
                }}
              >
                <PendingLabel
                  busy={pending === 'record' && openingId === record.id}
                  label={`${record.track === 'personal' ? 'Personal assessment' : 'Company assessment'} · ${record.stage ?? 'Starter guidance'}`}
                  pending="Opening…"
                />
                <span className="muted">{record.createdAt.slice(0, 10)}</span>
              </button>
              {openingId === record.id && <Feedback action="record" state={feedback} />}
            </li>
          ))}
        </ul>
      ) : (
        <p>You have no saved assessments yet. Choose Save at the end of an assessment.</p>
      )}
    </>
  );
}

function SavedContent({
  view,
  heading,
  busy,
  compact,
  embedded,
  onToggle,
}: Omit<AccountProps, 'view'> & {
  view: Extract<AccountView, { screen: 'saved' }>;
}): React.JSX.Element {
  return (
    <>
      <section className="result-overview">
        <StepHeading
          title={view.record.result.stage ?? 'Your starting point'}
          heading={heading}
          art={<QuestionArt dimension="improvement" />}
        />
        <p className="muted">
          {view.record.assessment.track === 'personal'
            ? 'Personal assessment'
            : 'Company assessment'}{' '}
          · Saved {view.record.createdAt.slice(0, 10)}
        </p>
        <StageMeaning stage={view.record.result.stage} />
        {typeof view.record.result.respondentNote === 'string' &&
          view.record.result.respondentNote !== '' && <p>{view.record.result.respondentNote}</p>}
        {view.record.result.provisional && (
          <p>Provisional result — some questions are unanswered.</p>
        )}
      </section>
      <PlanPanel
        actions={view.record.result.actions}
        compact={compact}
        embedded={embedded}
        busy={busy}
        onToggle={onToggle}
      >
        <section className="practice-card">
          <h2>Try it with a useful task</h2>
          <p>{view.record.result.exercise}</p>
        </section>
        <details>
          <summary>Full saved answers</summary>
          <p>{view.record.result.explanation}</p>
          <ul>
            {view.record.result.evidence.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <dl className="assessment-details">
            <dt>Your task</dt>
            <dd>{view.record.assessment.painPoint ?? 'Not provided'}</dd>
            <dt>Confidence before / after</dt>
            <dd>
              {view.record.assessment.confidenceBefore ?? '—'} /{' '}
              {view.record.assessment.confidenceAfter ?? '—'}
            </dd>
            {Object.entries(view.record.assessment.context ?? {})
              .filter(([key]) => key !== 'confirmed')
              .map(([key, value]) => (
                <div key={key}>
                  <dt>{key.replaceAll(/([A-Z])/g, ' $1')}</dt>
                  <dd>
                    {(Array.isArray(value) ? value.join(', ') : String(value)).replaceAll('_', ' ')}
                  </dd>
                </div>
              ))}
          </dl>
          <p className="muted">Rubric {view.record.assessment.rubricVersion}</p>
        </details>
      </PlanPanel>
    </>
  );
}

function ReceiptContent({
  view,
  heading,
}: Omit<AccountProps, 'view'> & {
  view: Extract<AccountView, { screen: 'receipt' }>;
}): React.JSX.Element {
  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        {receipts[view.action].title}
      </h1>
      <p role="status" className="notice">
        {receipts[view.action].message}
      </p>
      {view.action.startsWith('account_delet') && (
        <details key={view.action}>
          <summary>What happens to my data?</summary>
          <p>
            For security, we keep a small record that prevents deleted sessions from being used
            again. Recovery copies can retain deleted data for up to 30 days. ChatGPT conversations
            and your Google or GitHub account are separate.
          </p>
          {view.action === 'account_deletion_pending' && (
            <p>
              Access to your saved data is already blocked. We retry the remaining sign-in profile
              deletion automatically. Contact support if you need an update.
            </p>
          )}
        </details>
      )}
    </>
  );
}

function AccountContent(props: AccountProps): React.JSX.Element {
  const { view } = props;
  if (view.screen === 'history') return <HistoryContent {...props} view={view} />;
  if (view.screen === 'saved') return <SavedContent {...props} view={view} />;
  return <ReceiptContent {...props} view={view} />;
}
