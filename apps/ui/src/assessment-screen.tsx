import irelandLogo from '../assets/ai-ireland-logo.png';
import { AccountScreen } from './account';
import type { AssessmentController } from './assessment-controller';
import { ConfidenceStep } from './confidence-step';
import { Feedback, PendingLabel } from './feedback';
import { PlanPanel, StageMeaning } from './plan-panel';
import { GuestData } from './guest-data';
import { PrivacyScreen } from './privacy';
import { QuestionArt } from './question-art';
import { QuestionStep } from './question-step';
import { StepHeading } from './step-heading';
import { TaskStep } from './task-step';
import { AssessmentToolbar } from './toolbar';
import { TrackChoices } from './track-choices';

function PrivacyContent({
  controller,
}: {
  controller: AssessmentController;
}): React.JSX.Element | null {
  const {
    bridge,
    accountView,
    busyAction,
    busy,
    feedback,
    returnFromPrivacy,
    heading,
    downloadData,
    deleteAccount,
  } = controller;
  if (accountView?.screen !== 'privacy') return null;
  return (
    <PrivacyScreen
      guestControls={<GuestData bridge={bridge} onDeleted={controller.guestDeleted} />}
      view={accountView}
      heading={heading}
      busy={busy}
      embedded={bridge.embedded}
      onDownload={downloadData}
      canDownload={bridge.canDownload?.() ?? !!bridge.download}
      pending={busyAction}
      feedback={feedback}
      onDelete={deleteAccount}
      onBack={returnFromPrivacy}
    />
  );
}

function AccountContent({
  controller,
}: {
  controller: AssessmentController;
}): React.JSX.Element | null {
  const {
    bridge,
    accountView,
    busyAction,
    busy,
    feedback,
    openingId,
    heading,
    compact,
    setAccountView,
    openSaved,
    showHistory,
    togglePlan,
    showChoices,
  } = controller;
  if (!accountView || accountView.screen === 'privacy') return null;
  return (
    <AccountScreen
      view={accountView}
      heading={heading}
      busy={busy}
      onOpen={openSaved}
      pending={busyAction}
      feedback={feedback}
      openingId={openingId}
      onHistory={showHistory}
      compact={compact}
      embedded={bridge.embedded}
      onToggle={togglePlan}
      onStart={() => {
        setAccountView(null);
        showChoices();
      }}
    />
  );
}

function WelcomeContent({
  controller,
}: {
  controller: AssessmentController;
}): React.JSX.Element | null {
  const { bridge, busyAction, busy, feedback, opening, preferences, heading, chooseTrack } =
    controller;

  return (
    <>
      <div className="welcome-brand">
        {!bridge.embedded && (
          <img
            className="welcome-logo"
            src={irelandLogo}
            alt="AI Ireland"
            width="480"
            height="466"
          />
        )}
        <p className="eyebrow welcome-meta">6 questions · About 5 minutes</p>
      </div>
      <h1 ref={heading} tabIndex={-1}>
        Where would you like to start?
      </h1>
      <p>Find your starting point with AI and leave with a practical plan.</p>
      <TrackChoices
        busy={busy}
        onChoose={chooseTrack}
        preferred={preferences.preferredTrack}
        opening={busyAction === 'start' ? opening : undefined}
      />
      <Feedback action="start" state={feedback} />
      <p className="muted">No account needed. You can assess both.</p>
    </>
  );
}

function ResultContent({
  controller,
}: {
  controller: AssessmentController;
}): React.JSX.Element | null {
  const {
    bridge,
    view,
    busyAction,
    busy,
    feedback,
    heading,
    result,
    compact,
    save,
    restart,
    togglePlan,
  } = controller;
  if (!view || !result) return null;
  return (
    <>
      <section className="result-overview">
        <StepHeading
          title={result.stage ?? 'Your starting point'}
          heading={heading}
          art={<QuestionArt dimension="improvement" />}
        />
        <StageMeaning stage={result.stage} />
        {typeof result.respondentNote === 'string' && result.respondentNote !== '' && (
          <p className="muted">{result.respondentNote}</p>
        )}
        {result.provisional && <p>Provisional result — some questions are unanswered.</p>}
      </section>
      <PlanPanel
        actions={result.actions}
        compact={compact}
        embedded={bridge.embedded}
        busy={busy}
        onToggle={togglePlan}
      >
        {result.strengths.length > 0 && (
          <details className="foundation-card">
            <summary>Your foundations</summary>
            <ul>
              {result.strengths.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        )}
        <section className="practice-card">
          <h2>Try it with a useful task</h2>
          <p>{result.exercise}</p>
        </section>
        <details>
          <summary>Ways to keep learning</summary>
          <p>{result.learningTopics.join(' · ')}</p>
          <p>{result.trainingFormats.join(' · ')}</p>
        </details>
        {result.confidenceBefore !== null && result.confidenceAfter !== null && (
          <p>
            Confidence: {result.confidenceBefore}/5 before · {result.confidenceAfter}/5 now.
          </p>
        )}
      </PlanPanel>
      <div className="actions">
        <button className={compact ? 'secondary' : undefined} disabled={busy} onClick={save}>
          <PendingLabel
            busy={busyAction === 'save'}
            label="Save full answers and plan"
            pending="Saving…"
          />
        </button>
      </div>
      <Feedback action="save" state={feedback} />
      <SaveConnection controller={controller} />
      <p className="muted">
        Results are saved on completion. Sign in and choose Save to link this result to your
        account.
        {view.assessment.context && ' Your confirmed professional context is included.'}
      </p>
      <details>
        <summary>Why this result?</summary>
        <p>{result.explanation}</p>
        <ul>
          {result.evidence.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="muted">
          {result.answered} of 6 questions answered · Rubric {result.rubricVersion}
        </p>
        <button className="text-button" disabled={busy} onClick={restart}>
          Start a fresh assessment
        </button>
      </details>
    </>
  );
}

function QuestionnaireContent({
  controller,
}: {
  controller: AssessmentController;
}): React.JSX.Element | null {
  const {
    view,
    step,
    direction,
    busyAction,
    busy,
    feedback,
    preferences,
    question,
    answer,
    showChoices,
    showPrivacy,
    navigate,
  } = controller;
  if (!view) return null;
  return (
    <section
      className="assessment-step"
      data-direction={direction}
      data-step-kind={step >= 0 && step < 6 ? 'question' : 'optional'}
    >
      <QuestionProgress step={step} track={view.assessment.track} />
      <div className="step-content" key={`${view.assessment.track}-${String(step)}`}>
        <StepContent controller={controller} />
      </div>
      <AssessmentToolbar
        key={`toolbar-${view.assessment.track}-${String(step)}`}
        busy={busy}
        privacyBusy={busyAction === 'privacy'}
        feedback={feedback}
        question={question}
        onBack={
          step > 0 || (step === 0 && preferences.includeConfidence)
            ? () => {
                navigate(step === 7 && !preferences.includeConfidence ? 5 : step - 1);
              }
            : undefined
        }
        onHome={showChoices}
        onSkip={
          question
            ? () => {
                answer('skip');
              }
            : undefined
        }
        onPrivacy={showPrivacy}
      />
    </section>
  );
}

export function AssessmentScreen({
  controller,
}: {
  controller: AssessmentController;
}): React.JSX.Element {
  const { accountView, view, result, step } = controller;
  if (accountView?.screen === 'privacy') return <PrivacyContent controller={controller} />;
  if (accountView) return <AccountContent controller={controller} />;
  if (!view) return <WelcomeContent controller={controller} />;
  if (result && step === 8) return <ResultContent controller={controller} />;
  return <QuestionnaireContent controller={controller} />;
}

function SaveConnection({ controller }: { controller: AssessmentController }): React.JSX.Element {
  const { bridge, needsConnection, feedback, busy, busyAction, connectAccount } = controller;
  return (
    <>
      {bridge.embedded &&
        (needsConnection ||
          feedback?.action === 'connect' ||
          bridge.accountSaved?.() === false) && (
          <div className="connection-recovery">
            <button className="secondary" disabled={busy} onClick={connectAccount}>
              <PendingLabel
                busy={busyAction === 'connect'}
                label="Connect account in ChatGPT"
                pending="Connecting…"
              />
            </button>
            <Feedback action="connect" state={feedback} />
          </div>
        )}
      {!bridge.embedded && needsConnection && (
        <p>
          <a href="/account/login" target="_blank" rel="noopener noreferrer">
            Sign in to save (opens in a new tab)
          </a>
        </p>
      )}
    </>
  );
}

function StepContent({
  controller,
}: {
  controller: AssessmentController;
}): React.JSX.Element | null {
  const {
    view,
    step,
    bridge,
    painPoint,
    busy,
    heading,
    confidence,
    setPainPoint,
    finish,
    busyAction,
    feedback,
    question,
    answer,
  } = controller;
  if (!view) return null;
  if (step === -1 || step === 6)
    return (
      <ConfidenceStep
        after={step === 6}
        track={view.assessment.track}
        value={step === -1 ? view.assessment.confidenceBefore : view.assessment.confidenceAfter}
        busy={busy}
        heading={heading}
        onChoose={confidence}
      />
    );
  if (step === 7)
    return (
      <TaskStep
        embedded={bridge.embedded}
        value={painPoint}
        busy={busy}
        heading={heading}
        onChange={(value) => {
          setPainPoint(value);
        }}
        onFinish={finish}
        pending={busyAction === 'finish'}
        feedback={feedback}
      />
    );
  if (question)
    return (
      <QuestionStep
        question={question}
        value={view.assessment.answers[question.id]}
        busy={busy}
        heading={heading}
        onAnswer={answer}
      />
    );
  return null;
}
function QuestionProgress({
  step,
  track,
}: {
  step: number;
  track: 'personal' | 'company';
}): React.JSX.Element {
  return (
    <div className="question-progress">
      <div className="progress-label">
        <p className="flow-context muted">
          {track === 'company' ? 'Company assessment' : 'Personal assessment'}
        </p>
        <p className={step >= 0 && step < 6 ? 'muted' : 'sr-only'}>{progressLabel(step)}</p>
      </div>
      <div className="progress-segments" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <span key={index} className={segmentClass(index, step)} />
        ))}
      </div>
      <progress
        className="sr-only"
        aria-label="Readiness questions completed"
        value={Math.max(0, Math.min(step, 6))}
        max={6}
      />
    </div>
  );
}
function progressLabel(step: number): string {
  if (step < 0) return 'Optional check-in';
  if (step < 6) return `Question ${String(step + 1)} of 6`;
  return step === 6 ? 'Optional reflection' : 'Your next step';
}
function segmentClass(index: number, step: number): string {
  if (index < step) return 'complete';
  return index === step ? 'current' : '';
}
