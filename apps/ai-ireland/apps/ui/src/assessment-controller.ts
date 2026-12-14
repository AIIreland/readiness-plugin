import { background } from './background';
import type {
  AccountView,
  Assessment,
  Choice,
  MetricEvent,
  Personalization,
  PrivacyView,
  RubricVersion,
  Track,
  View,
} from '@ai-ireland/contracts';
import {
  accountDeletionResultSchema,
  DEFAULT_PREFERENCES,
  listSchema,
  privacyInformationSchema,
  questionnaireSchema,
  resultSchema,
  savedSchema,
} from '@ai-ireland/contracts';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  assessmentReducer,
  currentDraft,
  firstStep,
  initialState,
  stepAt,
  stepIndex,
} from './assessment-state';
import type { Bridge } from './bridge';
import { AccountConnectionError } from './bridge';
import type { ActionName, FeedbackState } from './feedback';

function empty(
  track: Track,
  context: Personalization | undefined,
  rubricVersion: RubricVersion,
): Assessment {
  return { track, rubricVersion, answers: {}, ...(context ? { context } : {}) };
}
function useController(bridge: Bridge) {
  const [expanded, setExpanded] = useState(!bridge.embedded);
  const [state, dispatch] = useReducer(
    assessmentReducer,
    bridge.preferences?.() ?? DEFAULT_PREFERENCES,
    initialState,
  );
  const draft = currentDraft(state);
  const view = draft?.view ?? null;
  const accountView =
    state.screen.screen === 'welcome' || state.screen.screen === 'assessment' ? null : state.screen;
  const pendingContext = state.context;
  const preferences = state.preferences;
  const direction = state.direction;
  const step = stepIndex(draft?.step ?? firstStep(preferences));
  const painPoint = draft?.task ?? '';
  function setPainPoint(value: string): void {
    dispatch({ type: 'taskChanged', value });
  }
  function setAccountView(view: AccountView | PrivacyView | null): void {
    dispatch({ type: 'accountShown', view });
  }
  function setPendingContext(value: Personalization | undefined): void {
    dispatch({ type: 'contextChanged', value });
  }
  function setPreferences(value: typeof preferences): void {
    dispatch({ type: 'preferencesChanged', value });
  }
  const [busyAction, setBusyAction] = useState<ActionName | null>(null);
  const [connecting, setConnecting] = useState(bridge.embedded);
  const busy = isBusy(busyAction, connecting);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [needsConnection, setNeedsConnection] = useState(false);
  const [openingId, setOpeningId] = useState<string>();
  const [opening, setOpening] = useState<Track>();
  const privacyReturn = useRef<AccountView | null>(null);
  const operation = useRef(0);
  const finishing = useRef(false);
  const pendingSaves = useRef(new Map<string, symbol>());
  const invalidate = useCallback(() => {
    operation.current++;
  }, []);
  const heading = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);
  const applyView = useCallback((next: View, restoreTask: boolean) => {
    dispatch({ type: 'commit', view: next, restoreTask });
  }, []);
  useEffect(() => {
    let active = true;
    const unsubscribePreferences = bridge.subscribePreferences?.((value) => {
      dispatch({ type: 'preferencesChanged', value });
    });
    const unsubscribe = bridge.subscribe((next) => {
      setConnecting(false);
      operation.current++;
      setBusyAction(null);
      setFeedback(null);
      setNeedsConnection(false);
      const effective = bridge.preferences?.() ?? DEFAULT_PREFERENCES;
      dispatch({ type: 'hostView', view: next, preferences: effective });
    });
    const connectionVersion = operation.current;
    void bridge
      .connect()
      .then(() => {
        if (active) setConnecting(false);
      })
      .catch(() => {
        if (!active) return;
        setConnecting(false);
        if (operation.current !== connectionVersion) return;
        setFeedback({
          action: 'connection',
          kind: 'error',
          message: 'The connection did not finish. Reopen this assessment to try again.',
        });
      });
    return () => {
      active = false;
      invalidate();
      unsubscribe();
      unsubscribePreferences?.();
    };
  }, [bridge, applyView, invalidate]);
  useEffect(() => {
    heading.current?.focus({ preventScroll: bridge.embedded });
  }, [step, view?.assessment.track, accountView, bridge.embedded]);
  function emit(event: MetricEvent) {
    background(bridge.event?.(event), () => undefined);
  }
  async function execute(
    action: (isCurrent: () => boolean) => Promise<void>,
    failureMessage = 'We could not update your examples. Your answers are still here. Please try again.',
    actionName: ActionName = 'context',
  ) {
    const version = ++operation.current;
    const isCurrent = () => operation.current === version;
    setBusyAction(actionName);
    setFeedback(null);
    try {
      await action(isCurrent);
    } catch (error) {
      if (!isCurrent()) return;
      const needsAccount = error instanceof AccountConnectionError;
      setNeedsConnection(needsAccount && actionName === 'save');
      setFeedback({
        action: actionName,
        kind: 'error',
        message: needsAccount ? connectionMessage(bridge.embedded) : failureMessage,
      });
    } finally {
      if (actionName === 'finish') finishing.current = false;
      if (isCurrent()) setBusyAction(null);
    }
  }
  function run(
    action: (isCurrent: () => boolean) => Promise<void>,
    failureMessage?: string,
    actionName?: ActionName,
  ): void {
    background(execute(action, failureMessage, actionName), () => {
      setFeedback({
        action: actionName ?? 'context',
        kind: 'error',
        message: failureMessage ?? 'This action could not be completed. Please try again.',
      });
    });
  }
  function returnFromPrivacy(): void {
    setAccountView(privacyReturn.current);
    privacyReturn.current = null;
    setFeedback(null);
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
    dispatch({ type: 'navigate', step: stepAt(next) });
  }
  function chooseTrack(track: Track) {
    setOpening(track);
    run(
      async (isCurrent) => {
        const previous = state.drafts[track];
        if (previous) {
          dispatch({ type: 'trackSelected', track });
          remember(previous.view);
          return;
        }
        startedAt.current = Date.now();
        emit({ event: 'started', track });
        const questions = questionnaireSchema.parse(
          await bridge.call('get_assessment', {
            track,
            ...(pendingContext ? { context: pendingContext } : {}),
          }),
        );
        if (!isCurrent()) return;
        const effective = bridge.preferences?.() ?? preferences;
        setPreferences(effective);
        commit({
          assessment: empty(track, pendingContext, questions.rubricVersion),
          questionnaire: questions,
          result: null,
        });
        dispatch({ type: 'navigate', step: firstStep(effective) });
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
    if (!view || finishing.current) return;
    finishing.current = true;
    run(
      async (isCurrent) => {
        const assessment = { ...view.assessment };
        if (!bridge.embedded) {
          if (painPoint.trim() !== '') assessment.painPoint = painPoint;
          else delete assessment.painPoint;
        }
        const result = resultSchema.parse(await bridge.call('evaluate_assessment', { assessment }));
        if (!isCurrent()) return;
        commit({ ...view, assessment, result });
        const elapsed = (Date.now() - startedAt.current) / 1000;
        emit({
          event: 'completed',
          track: assessment.track,
          duration: durationCategory(elapsed),
          ...(result.confidenceBefore !== null && result.confidenceAfter !== null
            ? { confidenceDelta: result.confidenceAfter - result.confidenceBefore }
            : {}),
        });
        navigate(8);
        await autoSave(assessment, isCurrent);
      },
      'We could not prepare your plan. Your answers are still here. Try again.',
      'finish',
    );
  }
  function restart() {
    if (!view || busy) return;
    startedAt.current = Date.now();
    emit({ event: 'reassessed', track: view.assessment.track });
    const next = {
      ...view,
      assessment: empty(
        view.assessment.track,
        view.assessment.context,
        view.questionnaire.rubricVersion,
      ),
      result: null,
    };
    dispatch({ type: 'restarted', view: next });
    remember(next);
  }
  async function persist(assessment: Assessment, isCurrent: () => boolean): Promise<void> {
    const snapshot = JSON.stringify(assessment);
    if (pendingSaves.current.has(snapshot)) return;
    const token = Symbol('save');
    pendingSaves.current.set(snapshot, token);
    try {
      let key = draft?.saveKeys.get(snapshot);
      if (!(typeof key === 'string' && key !== '')) {
        key = crypto.randomUUID();
        dispatch({ type: 'saveKeyAdded', snapshot, key });
      }
      await bridge.call('save_assessment', { assessment, idempotencyKey: key, consent: true });
      if (!isCurrent()) return;
      setNeedsConnection(false);
      setFeedback({
        action: 'save',
        kind: 'notice',
        message: 'Your full answers and action plan have been saved.',
      });
    } finally {
      if (pendingSaves.current.get(snapshot) === token) pendingSaves.current.delete(snapshot);
    }
  }
  async function autoSave(assessment: Assessment, isCurrent: () => boolean): Promise<void> {
    try {
      if (!isCurrent()) return;
      setBusyAction('save');
      await persist(assessment, isCurrent);
    } catch (error) {
      if (!isCurrent()) return;
      setNeedsConnection(error instanceof AccountConnectionError);
      setFeedback({
        action: 'save',
        kind: 'error',
        message:
          'Your plan is ready, but automatic saving did not finish. Choose Save to retry. Your answers are still here.',
      });
    }
  }
  function save() {
    if (!view || pendingSaves.current.has(JSON.stringify(view.assessment))) return;
    run(
      async (isCurrent) => {
        await persist(view.assessment, isCurrent);
      },
      'We could not save your assessment. Your answers are still here. Try Save again.',
      'save',
    );
  }
  function clearContext() {
    if (!view) return;
    run(async (isCurrent) => {
      const assessment = { ...view.assessment };
      delete assessment.context;
      const questions = questionnaireSchema.parse(
        await bridge.call('get_assessment', {
          track: assessment.track,
          rubricVersion: assessment.rubricVersion,
        }),
      );
      if (!isCurrent()) return;
      const result = view.result
        ? resultSchema.parse(await bridge.call('evaluate_assessment', { assessment }))
        : null;
      if (!isCurrent()) return;
      commit({ assessment, questionnaire: questions, result });
      setPendingContext(undefined);
    });
  }
  function openSaved(id: string) {
    setOpeningId(id);
    run(
      async (isCurrent) => {
        const record = savedSchema.parse(await bridge.call('get_saved_assessment', { id }));
        if (!isCurrent()) return;
        setAccountView({ screen: 'saved', record });
      },
      'We could not open that saved assessment. Please try again.',
      'record',
    );
  }
  function showHistory() {
    run(
      async (isCurrent) => {
        const history = listSchema.parse(await bridge.call('list_assessments', {}));
        if (!isCurrent()) return;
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
    dispatch({ type: 'welcome' });
    setFeedback(null);
  }
  const result = view?.result;
  const compact = bridge.embedded && !expanded;
  function showPrivacy() {
    run(
      async (isCurrent) => {
        const information = privacyInformationSchema.parse(
          await bridge.call('get_privacy_information', {}),
        );
        if (!isCurrent()) return;
        privacyReturn.current = accountView?.screen === 'privacy' ? null : accountView;
        setAccountView(information.view);
      },
      'We could not open privacy information. Please try again.',
      'privacy',
    );
  }
  function downloadData() {
    run(
      async (isCurrent) => {
        if (!bridge.download) throw new Error('Download unavailable');
        await bridge.download();
        if (!isCurrent()) return;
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
    run(
      async (isCurrent) => {
        const result = accountDeletionResultSchema.parse(
          await bridge.call('delete_account', { confirmation: 'delete' }),
        );
        // Successful erasure must clear local data even if the host supplied
        // another screen while deletion was pending. Invalidate its requests.
        if (!isCurrent()) {
          operation.current++;
          setBusyAction(null);
        }
        privacyReturn.current = null;
        pendingSaves.current.clear();
        dispatch({ type: 'deleted', status: result.status });
        background(bridge.clear?.(), () => undefined);
      },
      'We could not confirm whether account deletion finished. Reopen your account page or contact support to check.',
      'delete',
    );
  }
  function guestDeleted(): void {
    operation.current++;
    setBusyAction(null);
    pendingSaves.current.clear();
    dispatch({ type: 'guestDeleted' });
  }
  function connectAccount() {
    run(
      async (isCurrent) => {
        await bridge.message(
          'Help me connect my AI Ireland account so I can save this assessment. Preserve my current answers. Do not save anything until I choose Save again.',
        );
        if (!isCurrent()) return;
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
  return {
    returnFromPrivacy,
    guestDeleted,
    bridge,
    expanded,
    view,
    accountView,
    pendingContext,
    step,
    direction,
    busyAction,
    connecting,
    busy,
    feedback,
    needsConnection,
    openingId,
    opening,
    preferences,
    privacyReturn,
    painPoint,
    heading,
    result,
    compact,
    question,
    setAccountView,
    setFeedback,
    setPainPoint,
    chooseTrack,
    confidence,
    answer,
    finish,
    save,
    restart,
    clearContext,
    openSaved,
    showHistory,
    togglePlan,
    showChoices,
    showPrivacy,
    downloadData,
    deleteAccount,
    connectAccount,
    navigate,
  };
}
export type AssessmentController = ReturnType<typeof useController>;
export function useAssessmentController(bridge: Bridge): AssessmentController {
  return useController(bridge);
}

function isBusy(action: ActionName | null, connecting: boolean): boolean {
  return action !== null || connecting;
}

function connectionMessage(embedded: boolean): string {
  return embedded
    ? 'Connect your AI Ireland account in ChatGPT, then try this action again. Your current answers are still here.'
    : 'Sign in to save your assessment. Your current answers are still here.';
}
function durationCategory(seconds: number): MetricEvent['duration'] {
  if (seconds < 120) return 'under_2m';
  if (seconds < 300) return '2_to_5m';
  if (seconds < 600) return '5_to_10m';
  return 'over_10m';
}
