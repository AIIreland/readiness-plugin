import { describe, it, expect } from 'vitest';
import { DEFAULT_PREFERENCES } from '@ai-ireland/contracts';
import type { View } from '@ai-ireland/contracts';
import { questionnaire, evaluate } from '@ai-ireland/domain';
import { assessment } from '../fixtures';
import {
  assessmentReducer as reduce,
  currentDraft,
  initialState,
  stepAt,
  stepIndex,
  resumeStep,
} from '../../apps/ui/src/assessment-state';
const view = (track: 'personal' | 'company' = 'personal'): View => ({
  assessment: assessment({ track, answers: {} }),
  questionnaire: questionnaire(track),
  result: null,
});
describe('assessment state', () => {
  it('keeps task, position and save identity together per track', () => {
    let state = reduce(initialState(), { type: 'commit', view: view(), restoreTask: true });
    state = reduce(state, { type: 'taskChanged', value: 'Draft a proposal' });
    state = reduce(state, { type: 'navigate', step: { kind: 'question', dimension: 'checking' } });
    state = reduce(state, { type: 'saveKeyAdded', snapshot: 'snapshot', key: 'key' });
    const personal = currentDraft(state);
    state = reduce(state, { type: 'commit', view: view('company'), restoreTask: true });
    state = reduce(state, { type: 'taskChanged', value: 'Team workflow' });
    state = reduce(state, { type: 'trackSelected', track: 'personal' });
    expect(currentDraft(state)).toEqual(personal);
    state = reduce(state, { type: 'navigate', step: { kind: 'question', dimension: 'prompting' } });
    expect(state.direction).toBe('back');
    state = reduce(state, { type: 'commit', view: view(), restoreTask: false });
    expect(currentDraft(state)?.task).toBe('Draft a proposal');
    state = reduce(state, { type: 'restarted', view: view() });
    expect(currentDraft(state)).toMatchObject({
      task: '',
      step: { kind: 'confidenceBefore' },
      saveKeys: new Map(),
    });
  });
  it('handles empty drafts, optional steps and privacy return without inventing a draft', () => {
    const empty = initialState();
    expect(reduce(empty, { type: 'taskChanged', value: 'ignored' })).toBe(empty);
    expect(reduce(empty, { type: 'navigate', step: { kind: 'task' } }).drafts).toEqual({});
    expect(reduce(empty, { type: 'accountShown', view: null }).screen).toEqual({
      screen: 'welcome',
    });
    let state = reduce(empty, { type: 'commit', view: view(), restoreTask: false });
    state = reduce(state, {
      type: 'preferencesChanged',
      value: { ...DEFAULT_PREFERENCES, includeConfidence: false },
    });
    state = reduce(state, { type: 'trackSelected', track: 'personal' });
    expect(currentDraft(state)?.step).toEqual({ kind: 'question', dimension: 'use' });
    state = reduce(state, { type: 'navigate', step: { kind: 'confidenceAfter' } });
    state = reduce(state, { type: 'trackSelected', track: 'personal' });
    expect(currentDraft(state)?.step).toEqual({ kind: 'task' });
    state = reduce(state, { type: 'accountShown', view: { screen: 'history', assessments: [] } });
    state = reduce(state, { type: 'accountShown', view: null });
    expect(state.screen).toEqual({ screen: 'assessment', track: 'personal' });
    state = reduce(state, { type: 'trackSelected', track: 'personal' });
    expect(currentDraft(state)?.step.kind).toBe('task');
  });
  it('maps named steps and derives progress from explicit evidence', () => {
    for (let index = -1; index <= 8; index++) expect(stepIndex(stepAt(index))).toBe(index);
    expect(() => stepAt(99)).toThrow('Invalid assessment step');
    const noConfidence = { ...DEFAULT_PREFERENCES, includeConfidence: false };
    expect(resumeStep(view(), noConfidence)).toEqual({ kind: 'question', dimension: 'use' });
    const complete = { ...view(), assessment: assessment() };
    expect(resumeStep(complete, DEFAULT_PREFERENCES)).toEqual({ kind: 'confidenceAfter' });
    expect(resumeStep(complete, noConfidence)).toEqual({ kind: 'task' });
    expect(
      resumeStep({ ...complete, result: evaluate(complete.assessment) }, noConfidence),
    ).toEqual({ kind: 'result' });
    expect(
      resumeStep(
        { ...view(), assessment: assessment({ answers: { use: '1' } }) },
        DEFAULT_PREFERENCES,
      ),
    ).toEqual({ kind: 'question', dimension: 'prompting' });
  });
  it.each(['complete', 'pending'] as const)(
    'erases every draft and preference on %s deletion',
    (status) => {
      let state = reduce(initialState(), {
        type: 'hostView',
        view: view(),
        preferences: DEFAULT_PREFERENCES,
      });
      state = reduce(state, {
        type: 'contextChanged',
        value: { confirmed: true, role: 'Developer' },
      });
      state = reduce(state, { type: 'deleted', status });
      expect(state.drafts).toEqual({});
      expect(state.context).toBeUndefined();
      expect(state.activeTrack).toBeUndefined();
      expect(state.preferences).toEqual(DEFAULT_PREFERENCES);
    },
  );
});
