import { Feedback, PendingLabel } from './feedback';
import type { ActionName, FeedbackState } from './feedback';
import { GhostButton } from './icons';
import { useState } from 'react';
import type { RefObject } from 'react';
import { PRIVACY_ANSWERS, PRIVACY_SOURCES } from '@ai-ireland/contracts';
import type { PrivacyView } from '@ai-ireland/contracts';

export function PrivacyScreen({
  guestControls,
  view,
  heading,
  busy,
  embedded,
  onDownload,
  onDelete,
  onBack,
  canDownload,
  pending,
  feedback,
}: {
  guestControls?: React.ReactNode;
  view: PrivacyView;
  canDownload: boolean;
  pending: ActionName | null;
  feedback: FeedbackState | null;
  heading: RefObject<HTMLHeadingElement | null>;
  busy: boolean;
  embedded: boolean;
  onDownload: () => void;
  onDelete: () => void;
  onBack: () => void;
}): React.JSX.Element {
  const [confirmation, setConfirmation] = useState('');
  return (
    <>
      <GhostButton icon="back" label="Back" disabled={busy} onClick={onBack} />
      <h1 ref={heading} tabIndex={-1}>
        Privacy &amp; my data
      </h1>
      <p>
        Completed assessments are saved automatically, including guest results, until you delete
        them.
      </p>
      {guestControls}
      <section className="practice-card">
        <h2>Download your data</h2>
        <p>
          Get your saved answers, plans, preferences, sign-in profile and connection details as a
          JSON file. Sign in to access your account data.
        </p>
        {embedded && canDownload && (
          <button disabled={busy} onClick={onDownload}>
            <PendingLabel
              busy={pending === 'download'}
              label="Download all my data"
              pending="Preparing download…"
            />
          </button>
        )}
        <Feedback action="download" state={feedback} />
        {embedded && canDownload ? (
          <details open={feedback?.action === 'download' && feedback.kind === 'error'}>
            <summary>Other download options</summary>
            <p>
              <a href={`${view.accountUrl}/export`} target="_blank" rel="noopener noreferrer">
                Download in browser (sign-in may be needed)
              </a>
            </p>
          </details>
        ) : (
          <p>
            <a
              className="button-link"
              href={`${view.accountUrl}/export`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Download in browser (sign-in may be needed)
            </a>
          </p>
        )}
      </section>
      <h2>GDPR &amp; privacy questions</h2>
      {PRIVACY_ANSWERS.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
      <p>
        <a href={view.supportUrl} target="_blank" rel="noopener noreferrer">
          Ask a privacy question or make a rights request
        </a>
      </p>
      <details>
        <summary>Privacy references</summary>
        <ul className="privacy-sources">
          {PRIVACY_SOURCES.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.title}
              </a>
            </li>
          ))}
        </ul>
      </details>
      <details className="danger-zone">
        <summary>Delete my account permanently</summary>
        <p>
          This permanently removes your live saved assessments, preferences and AI Ireland sign-in
          profile, and invalidates your sessions. This cannot be undone. Download your data first if
          you want a copy.
        </p>
        <p>
          ChatGPT conversations and Google/GitHub accounts are managed separately. A minimal
          security marker remains; recovery history may retain deleted data for up to 30 days.
          Provider cleanup will be retried if needed.
        </p>
        {embedded ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (confirmation === 'delete' && !busy) onDelete();
            }}
          >
            <label htmlFor="delete-confirm">
              Type <strong>delete</strong> to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              value={confirmation}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              pattern="delete"
              disabled={busy}
              onChange={(event) => {
                setConfirmation(event.target.value);
              }}
            />
            <button
              className="danger-button"
              disabled={busy || confirmation !== 'delete'}
              type="submit"
            >
              <PendingLabel
                busy={pending === 'delete'}
                label="Delete my account permanently"
                pending="Deleting…"
              />
            </button>
            <Feedback action="delete" state={feedback} />
          </form>
        ) : (
          <p>
            <a href={view.accountUrl} target="_blank" rel="noopener noreferrer">
              Sign in to delete your account
            </a>
          </p>
        )}
      </details>
      <p>
        <button className="secondary" disabled={busy} onClick={onBack}>
          Back to assessment
        </button>
      </p>
      <p className="muted">
        <a href={view.privacyUrl} target="_blank" rel="noopener noreferrer">
          Full privacy notice
        </a>
      </p>
    </>
  );
}
