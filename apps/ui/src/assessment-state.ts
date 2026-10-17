import { DEFAULT_PREFERENCES, dimensionSchema } from '@ai-ireland/contracts';
import type {
  AccountView,
  AppView,
  Dimension,
  Personalization,
  Preferences,
  PrivacyView,
  Track,
  View,
} from '@ai-ireland/contracts';

export type AssessmentStep =
  | { kind: 'confidenceBefore' }
  | { kind: 'question'; dimension: Dimension }
  | { kind: 'confidenceAfter' }
  | { kind: 'task' }
  | { kind: 'result' };
export type Screen =
  { screen: 'welcome' } | { screen: 'assessment'; track: Track } | AccountView | PrivacyView;
export interface Draft {
  view: View;
  step: AssessmentStep;
  task: string;
  saveKeys: ReadonlyMap<string, string>;
}
export interface AssessmentState {
  screen: Screen;
  activeTrack: Track | undefined;
  drafts: Partial<Record<Track, Draft>>;
  context: Personalization | undefined;
  preferences: Preferences;
  direction: 'forward' | 'back';
}
export type AssessmentEvent =
  | { type: 'hostView'; view: AppView; preferences: Preferences }
  | { type: 'commit'; view: View; restoreTask: boolean }
  | { type: 'trackSelected'; track: Track }
  | { type: 'navigate'; step: AssessmentStep }
  | { type: 'taskChanged'; value: string }
  | { type: 'preferencesChanged'; value: Preferences }
  | { type: 'contextChanged'; value: Personalization | undefined }
  | { type: 'accountShown'; view: AccountView | PrivacyView | null }
  | { type: 'welcome' }
  | { type: 'guestDeleted' }
  | { type: 'deleted'; status: 'complete' | 'pending' }
  | { type: 'saveKeyAdded'; snapshot: string; key: string }
  | { type: 'restarted'; view: View };
export function initialState(preferences: Preferences = DEFAULT_PREFERENCES): AssessmentState {
  return {
    screen: { screen: 'welcome' },
    activeTrack: undefined,
    drafts: {},
    context: undefined,
    preferences,
    direction: 'forward',
  };
}
export function stepIndex(step: AssessmentStep): number {
  switch (step.kind) {
    case 'confidenceBefore':
      return -1;
    case 'question':
      return dimensionSchema.options.indexOf(step.dimension);
    case 'confidenceAfter':
      return 6;
    case 'task':
      return 7;
    case 'result':
      return 8;
  }
}
export function stepAt(index: number): AssessmentStep {
  if (index === -1) return { kind: 'confidenceBefore' };
  if (index === 6) return { kind: 'confidenceAfter' };
  if (index === 7) return { kind: 'task' };
  if (index === 8) return { kind: 'result' };
  const dimension = dimensionSchema.options[index];
  if (dimension === undefined) throw new Error('Invalid assessment step');
  return { kind: 'question', dimension };
}
export function firstStep(preferences: Preferences): AssessmentStep {
  return preferences.includeConfidence
    ? { kind: 'confidenceBefore' }
    : { kind: 'question', dimension: 'use' };
}
export function resumeStep(view: View, preferences: Preferences): AssessmentStep {
  if (view.result !== null) return { kind: 'result' };
  const started =
    Object.keys(view.assessment.answers).length > 0 ||
    view.assessment.confidenceBefore !== undefined;
  if (!started) return firstStep(preferences);
  const missing = view.questionnaire.questions.find(
    (q) => view.assessment.answers[q.id] === undefined,
  );
  if (missing) return { kind: 'question', dimension: missing.id };
  if (view.assessment.confidenceAfter === undefined && preferences.includeConfidence)
    return { kind: 'confidenceAfter' };
  return { kind: 'task' };
}
export function currentDraft(state: AssessmentState): Draft | undefined {
  return state.activeTrack === undefined ? undefined : state.drafts[state.activeTrack];
}
function updateDraft(state: AssessmentState, update: (draft: Draft) => Draft): AssessmentState {
  const draft = currentDraft(state);
  if (!draft || state.activeTrack === undefined) return state;
  return { ...state, drafts: { ...state.drafts, [state.activeTrack]: update(draft) } };
}
function commit(state: AssessmentState, view: View, restoreTask: boolean): AssessmentState {
  const track = view.assessment.track;
  const old = state.drafts[track];
  const task = restoreTask ? (view.assessment.painPoint ?? '') : (old?.task ?? '');
  const draft: Draft = {
    view,
    task,
    step: old?.step ?? firstStep(state.preferences),
    saveKeys: old?.saveKeys ?? new Map(),
  };
  return {
    ...state,
    activeTrack: track,
    screen: { screen: 'assessment', track },
    drafts: { ...state.drafts, [track]: draft },
  };
}
function hostView(
  state: AssessmentState,
  view: AppView,
  preferences: Preferences,
): AssessmentState {
  const next = { ...state, preferences };
  if ('screen' in view) {
    if (view.screen === 'welcome')
      return { ...next, screen: view, activeTrack: undefined, context: view.context };
    return { ...next, screen: view };
  }
  const loaded = commit(next, view, true);
  return updateDraft(loaded, (draft) => ({ ...draft, step: resumeStep(view, preferences) }));
}
function selectTrack(state: AssessmentState, track: Track): AssessmentState {
  const selected: AssessmentState = {
    ...state,
    activeTrack: track,
    screen: { screen: 'assessment', track },
    direction: 'forward',
  };
  return updateDraft(selected, (draft) => {
    if (state.preferences.includeConfidence) return draft;
    if (draft.step.kind === 'confidenceBefore')
      return { ...draft, step: { kind: 'question', dimension: 'use' } };
    if (draft.step.kind === 'confidenceAfter') return { ...draft, step: { kind: 'task' } };
    return draft;
  });
}
export function assessmentReducer(state: AssessmentState, event: AssessmentEvent): AssessmentState {
  switch (event.type) {
    case 'hostView':
      return hostView(state, event.view, event.preferences);
    case 'commit':
      return commit(state, event.view, event.restoreTask);
    case 'trackSelected':
      return selectTrack(state, event.track);
    case 'navigate':
      return navigateDraft(state, event.step);
    case 'taskChanged':
      return updateDraft(state, (draft) => ({ ...draft, task: event.value }));
    case 'preferencesChanged':
      return { ...state, preferences: event.value };
    case 'contextChanged':
      return { ...state, context: event.value };
    case 'accountShown':
      return { ...state, screen: accountScreen(event.view, state) };
    case 'welcome':
      return { ...state, screen: { screen: 'welcome' }, activeTrack: undefined };
    case 'guestDeleted':
      return { ...initialState(state.preferences), screen: state.screen };
    case 'deleted':
      return {
        ...initialState(),
        screen: {
          screen: 'receipt',
          action: event.status === 'complete' ? 'account_deleted' : 'account_deletion_pending',
        },
      };
    case 'saveKeyAdded':
      return updateDraft(state, (draft) => ({
        ...draft,
        saveKeys: new Map(draft.saveKeys).set(event.snapshot, event.key),
      }));
    case 'restarted': {
      const next = commit(state, event.view, true);
      return updateDraft(next, (draft) => ({
        ...draft,
        step: firstStep(state.preferences),
        saveKeys: new Map(),
      }));
    }
  }
}

function navigateDraft(state: AssessmentState, step: AssessmentStep): AssessmentState {
  const previous = currentDraft(state)?.step ?? firstStep(state.preferences);
  return updateDraft(
    { ...state, direction: stepIndex(step) < stepIndex(previous) ? 'back' : 'forward' },
    (draft) => ({ ...draft, step }),
  );
}
function draftScreen(state: AssessmentState): Screen {
  return state.activeTrack === undefined
    ? { screen: 'welcome' }
    : { screen: 'assessment', track: state.activeTrack };
}

function accountScreen(view: AccountView | PrivacyView | null, state: AssessmentState): Screen {
  return view ?? draftScreen(state);
}
