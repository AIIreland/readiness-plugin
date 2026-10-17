import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RUBRIC_VERSION,
  DEFAULT_PREFERENCES,
  privacyInformationSchema,
  accountDeletionResultSchema,
  listSchema,
  questionnaireSchema,
  resultSchema,
  savedSchema,
} from '@ai-ireland/contracts';
import type {
  AccountView,
  PrivacyView,
  Assessment,
  Choice,
  MetricEvent,
  Personalization,
  Track,
  View,
} from '@ai-ireland/contracts';
import type { Bridge } from './bridge';
import { PersonalizationNotice } from './personalization';
import { PrivacyScreen } from './privacy';
import { AccountScreen } from './account';
import { PlanPanel, StageMeaning } from './plan-panel';
import { Feedback, PendingLabel } from './feedback';
import type { ActionName, FeedbackState } from './feedback';
import { AccountConnectionError } from './bridge';
import { TrackChoices } from './track-choices';
import { ConfidenceStep } from './confidence-step';
import { QuestionStep } from './question-step';
import { TaskStep } from './task-step';
import { StepHeading } from './step-heading';
import { QuestionArt } from './question-art';
import irelandLogo from '../assets/ai-ireland-logo.png';
import { AssessmentToolbar } from './toolbar';

function empty(track: Track, context?: Personalization): Assessment {
  return { track, rubricVersion: RUBRIC_VERSION, answers: {}, ...(context ? { context } : {}) };
}
export function AssessmentApp({ bridge }: { bridge: Bridge }) {
  const [expanded, setExpanded] = useState(!bridge.embedded);
  const [view, setView] = useState<View | null>(null);
  const [accountView, setAccountView] = useState<AccountView | PrivacyView | null>(null);
  const [pendingContext, setPendingContext] = useState<Personalization>();
  const [step, setStep] = useState(-1);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [drafts, setDrafts] = useState<Partial<Record<Track, View>>>({});
  const [busyAction, setBusyAction] = useState<ActionName | null>(null);
  const busy = busyAction !== null;
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [needsConnection, setNeedsConnection] = useState(false);
  const [openingId, setOpeningId] = useState<string>();
  const [opening, setOpening] = useState<Track>();
  const [preferences, setPreferences] = useState(bridge.preferences?.() ?? DEFAULT_PREFERENCES);
  const privacyReturn = useRef<AccountView | null>(null);
  const [painPoint, setPainPoint] = useState('');
  const taskDrafts = useRef<Partial<Record<Track, string>>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);
  const saveKeys = useRef<Partial<Record<Track, Map<string, string>>>>({});
  const applyView = useCallback((next: View, restoreTask: boolean) => {
    setView(next);
    setDrafts((current) => ({ ...current, [next.assessment.track]: next }));
    if (restoreTask) setPainPoint(next.assessment.painPoint ?? '');
  }, []);
  useEffect(() => {
    const unsubscribe = bridge.subscribe((next) => {
      setFeedback(null);
      setNeedsConnection(false);
      const effective = bridge.preferences?.() ?? DEFAULT_PREFERENCES;
      setPreferences(effective);
      if ('screen' in next && next.screen === 'welcome') {
        setView(null);
        setPendingContext(next.context);
        setAccountView(null);
        return;
      }
      if ('screen' in next) {
        setAccountView(next);
        return;
      }
      setAccountView(null);
      taskDrafts.current[next.assessment.track] = next.assessment.painPoint ?? '';
      applyView(next, true);
      const missing = next.questionnaire.questions.findIndex(
        (question) => next.assessment.answers[question.id] === undefined,
      );
      const started =
        Object.keys(next.assessment.answers).length > 0 ||
        next.assessment.confidenceBefore !== undefined;
      setStep(
        next.result
          ? 8
          : started
            ? missing >= 0
              ? missing
              : next.assessment.confidenceAfter === undefined
                ? effective.includeConfidence
                  ? 6
                  : 7
                : 7
            : effective.includeConfidence
              ? -1
              : 0,
      );
    });
    void bridge.connect().catch(() => {
      setFeedback({
        action: 'connection',
        kind: 'error',
        message: 'The connection did not finish. Reopen this assessment to try again.',
      });
    });
    return () => {
      unsubscribe();
    };
  }, [bridge, applyView]);
  useEffect(() => {
    heading.current?.focus({ preventScroll: bridge.embedded });
  }, [step, view?.assessment.track, accountView, bridge.embedded]);
  function emit(event: MetricEvent) {
    void bridge.event?.(event).catch(() => undefined);
  }
  async function run(
    action: () => Promise<void>,
    failureMessage = 'We could not update your examples. Your answers are still here. Please try again.',
    actionName: ActionName = 'context',
  ) {
    setBusyAction(actionName);
    setFeedback(null);
    try {
      await action();
    } catch (error) {
      const needsAccount = error instanceof AccountConnectionError;
      setNeedsConnection(needsAccount && actionName === 'save');
      setFeedback({
        action: actionName,
        kind: 'error',
        message: needsAccount
          ? bridge.embedded
            ? 'Connect your AI Ireland account in ChatGPT, then try this action again. Your current answers are still here.'
            : 'Sign in to save your assessment. Your current answers are still here.'
          : failureMessage,
      });
    } finally {
      setBusyAction(null);
    }
  }
  function remember(next: View) {
    void bridge.remember(next).catch(() => undefined);
  }
  function commit(next: View) {
    applyView(next, false);
    remember(next);
  }
  function navigate(next: number) {
    setFeedback(null);
    setDirection(next < step ? 'back' : 'forward');
    setStep(next);
  }
  function chooseTrack(track: Track) {
    setOpening(track);
    void run(
      async () => {
        const previous = drafts[track];
        if (previous) {
          applyView(previous, true);
          setPainPoint(taskDrafts.current[track] ?? previous.assessment.painPoint ?? '');
          remember(previous);
          navigate(previous.result ? 8 : preferences.includeConfidence ? -1 : 0);
          return;
        }
        startedAt.current = Date.now();
        setPainPoint('');
        emit({ event: 'started', track });
        const questions = questionnaireSchema.parse(
          await bridge.call('get_assessment', {
            track,
            ...(pendingContext ? { context: pendingContext } : {}),
          }),
        );
        const effective = bridge.preferences?.() ?? preferences;
        setPreferences(effective);
        commit({
          assessment: empty(track, pendingContext),
          questionnaire: questions,
          result: null,
        });
        navigate(effective.includeConfidence ? -1 : 0);
      },
      'We could not load your questions. Please choose an assessment to try again.',
      'start',
    );
  }
  function answer(value: Choice) {
    if (!view || busy) return;
    const question = view.questionnaire.questions[step];
    if (!question) return;
    commit({
      ...view,
      result: null,
      assessment: {
        ...view.assessment,
        answers: { ...view.assessment.answers, [question.id]: value },
      },
    });
    emit({ event: 'answered', track: view.assessment.track, dimension: question.id });
    navigate(step === 5 && !preferences.includeConfidence ? 7 : step + 1);
  }
  function confidence(value: number | undefined) {
    if (!view || busy) return;
    const assessment = { ...view.assessment };
    if (step === -1) {
      if (value !== undefined) assessment.confidenceBefore = value;
      else delete assessment.confidenceBefore;
    } else {
      if (value !== undefined) assessment.confidenceAfter = value;
      else delete assessment.confidenceAfter;
    }
    commit({ ...view, assessment });
    navigate(step === -1 ? 0 : 7);
  }
  function finish() {
    if (!view) return;
    void run(
      async () => {
        const assessment = { ...view.assessment };
        if (!bridge.embedded) {
          if (painPoint.trim()) assessment.painPoint = painPoint;
          else delete assessment.painPoint;
        }
        const result = resultSchema.parse(await bridge.call('evaluate_assessment', { assessment }));
        commit({ ...view, assessment, result });
        const elapsed = (Date.now() - startedAt.current) / 1000;
        emit({
          event: 'completed',
          track: assessment.track,
          duration:
            elapsed < 120
              ? 'under_2m'
              : elapsed < 300
                ? '2_to_5m'
                : elapsed < 600
                  ? '5_to_10m'
                  : 'over_10m',
          ...(result.confidenceBefore !== null && result.confidenceAfter !== null
            ? { confidenceDelta: result.confidenceAfter - result.confidenceBefore }
            : {}),
        });
        navigate(8);
      },
      'We could not prepare your plan. Your answers are still here. Try again.',
      'finish',
    );
  }
  function restart() {
    if (!view || busy) return;
    saveKeys.current[view.assessment.track] = new Map<string, string>();
    taskDrafts.current[view.assessment.track] = '';
    startedAt.current = Date.now();
    emit({ event: 'reassessed', track: view.assessment.track });
    commit({
      ...view,
      assessment: empty(view.assessment.track, view.assessment.context),
      result: null,
    });
    setPainPoint('');
    navigate(preferences.includeConfidence ? -1 : 0);
  }
  function save() {
    if (!view) return;
    void run(
      async () => {
        const snapshot = JSON.stringify(view.assessment);
        const keys = (saveKeys.current[view.assessment.track] ??= new Map<string, string>());
        let key = keys.get(snapshot);
        if (!key) {
          key = crypto.randomUUID();
          keys.set(snapshot, key);
        }
        await bridge.call('save_assessment', {
          assessment: view.assessment,
          idempotencyKey: key,
          consent: true,
        });
        setFeedback({
          action: 'save',
          kind: 'notice',
          message: 'Your full answers and action plan have been saved.',
        });
      },
      'We could not save your assessment. Your answers are still here. Try Save again.',
      'save',
    );
  }
  function clearContext() {
    if (!view) return;
    void run(async () => {
      const assessment = { ...view.assessment };
      delete assessment.context;
      const questions = questionnaireSchema.parse(
        await bridge.call('get_assessment', { track: assessment.track }),
      );
      const result = view.result
        ? resultSchema.parse(await bridge.call('evaluate_assessment', { assessment }))
        : null;
      commit({ assessment, questionnaire: questions, result });
      setPendingContext(undefined);
    });
  }
  function openSaved(id: string) {
    setOpeningId(id);
    void run(
      async () => {
        const record = savedSchema.parse(await bridge.call('get_saved_assessment', { id }));
        setAccountView({ screen: 'saved', record });
      },
      'We could not open that saved assessment. Please try again.',
      'record',
    );
  }
  function showHistory() {
    void run(
      async () => {
        const history = listSchema.parse(await bridge.call('list_assessments', {}));
        setAccountView({ screen: 'history', assessments: history.assessments });
      },
      'We could not load your saved assessments. Please try again.',
      'history',
    );
  }
  function togglePlan() {
    setExpanded((current) => !current);
  }
  function showChoices() {
    setView(null);
    navigate(-1);
    setFeedback(null);
  }
  const result = view?.result;
  const compact = bridge.embedded && !expanded;
  function showPrivacy() {
    void run(
      async () => {
        const information = privacyInformationSchema.parse(
          await bridge.call('get_privacy_information', {}),
        );
        privacyReturn.current = accountView?.screen === 'privacy' ? null : accountView;
        setAccountView(information.view);
      },
      'We could not open privacy information. Please try again.',
      'privacy',
    );
  }
  function downloadData() {
    void run(
      async () => {
        if (!bridge.download) throw new Error('Download unavailable');
        await bridge.download();
        setFeedback({
          action: 'download',
          kind: 'notice',
          message: 'Your data download was requested. Keep the file somewhere safe.',
        });
      },
      'We could not download your data. Connect your account and try again, or choose Download in browser. If you cancelled the download, nothing else is needed.',
      'download',
    );
  }
  function deleteAccount() {
    void run(
      async () => {
        const result = accountDeletionResultSchema.parse(
          await bridge.call('delete_account', { confirmation: 'delete' }),
        );
        privacyReturn.current = null;
        setPreferences(DEFAULT_PREFERENCES);
        setView(null);
        setDrafts({});
        setPendingContext(undefined);
        setPainPoint('');
        taskDrafts.current = {};
        saveKeys.current = {};
        setAccountView({
          screen: 'receipt',
          action: result.status === 'complete' ? 'account_deleted' : 'account_deletion_pending',
        });
        void bridge.clear?.().catch(() => undefined);
      },
      'We could not confirm whether account deletion finished. Reopen your account page or contact support to check.',
      'delete',
    );
  }
  function connectAccount() {
    void run(
      async () => {
        await bridge.message(
          'Help me connect my AI Ireland account so I can save this assessment. Preserve my current answers. Do not save anything until I choose Save again.',
        );
        setFeedback({
          action: 'connect',
          kind: 'notice',
          message: 'Continue account connection in ChatGPT, then choose Save again.',
        });
      },
      'We could not ask ChatGPT to connect your account. Use the AI Ireland app connection in ChatGPT settings, then return to Save.',
      'connect',
    );
  }
  const question = view?.questionnaire.questions[step];
  return (
    <main className={bridge.embedded ? 'assessment embedded' : 'assessment'} aria-busy={busy}>
      {!bridge.embedded && (
        <header className="assessment-header">
          <div className="eyebrow">AI Ireland</div>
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
      {!accountView && view?.assessment.context && (
        <PersonalizationNotice
          context={view.assessment.context}
          busy={busy}
          onClear={clearContext}
          pending={busyAction === 'context'}
          feedback={feedback}
        />
      )}
      {accountView?.screen === 'privacy' ? (
        <PrivacyScreen
          view={accountView}
          heading={heading}
          busy={busy}
          embedded={bridge.embedded}
          onDownload={downloadData}
          canDownload={bridge.canDownload?.() ?? !!bridge.download}
          pending={busyAction}
          feedback={feedback}
          onDelete={deleteAccount}
          onBack={() => {
            setAccountView(privacyReturn.current);
            privacyReturn.current = null;
            setFeedback(null);
          }}
        />
      ) : accountView ? (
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
            setView(null);
            navigate(-1);
          }}
        />
      ) : !view ? (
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
      ) : result && step === 8 ? (
        <>
          <section className="result-overview">
            <StepHeading
              title={result.stage ?? 'Your starting point'}
              heading={heading}
              art={<QuestionArt dimension="improvement" />}
            />
            <StageMeaning stage={result.stage} />
            {result.respondentNote && <p className="muted">{result.respondentNote}</p>}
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
          {bridge.embedded && (needsConnection || feedback?.action === 'connect') && (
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
          <p className="muted">
            Saving is optional and needs a connected account.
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
      ) : (
        <section
          className="assessment-step"
          data-direction={direction}
          data-step-kind={step >= 0 && step < 6 ? 'question' : 'optional'}
        >
          <div className="question-progress">
            <div className="progress-label">
              <p className="flow-context muted">
                {view.assessment.track === 'company' ? 'Company assessment' : 'Personal assessment'}
              </p>
              <p className={step >= 0 && step < 6 ? 'muted' : 'sr-only'}>
                {step < 0
                  ? 'Optional check-in'
                  : step < 6
                    ? `Question ${String(step + 1)} of 6`
                    : step === 6
                      ? 'Optional reflection'
                      : 'Your next step'}
              </p>
            </div>
            <div className="progress-segments" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <span
                  key={index}
                  className={index < step ? 'complete' : index === step ? 'current' : ''}
                />
              ))}
            </div>
            <progress
              className="sr-only"
              aria-label="Readiness questions completed"
              value={Math.max(0, Math.min(step, 6))}
              max={6}
            />
          </div>
          <div className="step-content" key={`${view.assessment.track}-${String(step)}`}>
            {step === -1 || step === 6 ? (
              <ConfidenceStep
                after={step === 6}
                track={view.assessment.track}
                value={
                  step === -1 ? view.assessment.confidenceBefore : view.assessment.confidenceAfter
                }
                busy={busy}
                heading={heading}
                onChoose={confidence}
              />
            ) : step === 7 ? (
              <TaskStep
                embedded={bridge.embedded}
                value={painPoint}
                busy={busy}
                heading={heading}
                onChange={(value) => {
                  setPainPoint(value);
                  taskDrafts.current[view.assessment.track] = value;
                }}
                onFinish={finish}
                pending={busyAction === 'finish'}
                feedback={feedback}
              />
            ) : question ? (
              <QuestionStep
                question={question}
                value={view.assessment.answers[question.id]}
                busy={busy}
                heading={heading}
                onAnswer={answer}
              />
            ) : null}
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
      )}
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
    </main>
  );
}
