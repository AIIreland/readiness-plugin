import irelandLogo from '../../shared/ai-ireland-logo.png';
import type { AssessmentController } from './assessment-controller';
import { AssessmentScreen } from './assessment-screen';
import type { Bridge } from './bridge';
import { Feedback } from './feedback';
import { PersonalizationNotice } from './personalization';
import { AssessmentToolbar } from './toolbar';

import { useAssessmentController } from './assessment-controller';
export function AssessmentApp({ bridge }: { bridge: Bridge }): React.JSX.Element {
  const controller = useAssessmentController(bridge);
  const { view, accountView, busyAction, busy, connecting, feedback, clearContext } = controller;
  return (
    <main
      className={bridge.embedded ? 'assessment embedded' : 'assessment standalone'}
      aria-busy={busy}
    >
      {!bridge.embedded && (
        <header className="assessment-header">
          <a href="/" aria-label="AI Ireland home">
            <img
              className="assessment-logo"
              src={irelandLogo}
              alt="AI Ireland"
              width="480"
              height="466"
            />
          </a>
          <nav aria-label="Account" className="account-links">
            <a
              href="/account/login"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Sign in (opens in a new tab)"
            >
              Sign in
            </a>
            <a
              href="/account"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="My assessments (opens in a new tab)"
            >
              My assessments
            </a>
          </nav>
        </header>
      )}
      <Feedback action="connection" state={feedback} />
      {connecting && <p role="status">Connecting to your assessment…</p>}
      {!accountView && view?.assessment.context && (
        <PersonalizationNotice
          context={view.assessment.context}
          busy={busy}
          onClear={clearContext}
          pending={busyAction === 'context'}
          feedback={feedback}
        />
      )}
      {<AssessmentScreen controller={controller} />}
      <ScreenToolbar controller={controller} />
    </main>
  );
}

function ScreenToolbar({ controller }: { controller: AssessmentController }): React.JSX.Element {
  const {
    accountView,
    view,
    result,
    step,
    busy,
    busyAction,
    feedback,
    showPrivacy,
    navigate,
    showChoices,
  } = controller;
  return (
    <>
      {accountView?.screen !== 'privacy' &&
        (accountView !== null || !view || (result && step === 8)) && (
          <AssessmentToolbar
            busy={busy}
            privacyBusy={busyAction === 'privacy'}
            feedback={feedback}
            onPrivacy={showPrivacy}
            onEdit={
              !accountView && result
                ? () => {
                    navigate(0);
                  }
                : undefined
            }
            onHome={!accountView && result ? showChoices : undefined}
            homeLabel="Choose another assessment"
          />
        )}
    </>
  );
}
