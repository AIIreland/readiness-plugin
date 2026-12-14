// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AssessmentApp } from '../../apps/ui/src/assessment';
import type { Bridge } from '../../apps/ui/src/bridge';
import type { AppView } from '@ai-ireland/contracts';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import { assessment, id, saved, secondId } from '../fixtures';
import { z } from 'zod';
import {
  parseToolOutput,
  assessmentSchema,
  trackSchema,
  rubricVersionSchema,
  personalizationSchema,
} from '@ai-ireland/contracts';
function deferred() {
  let resolve: (value: unknown) => void = () => undefined;
  let reject: (reason: Error) => void = () => undefined;
  const promise = new Promise<unknown>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function setup(embedded = false) {
  let listener: ((view: AppView) => void) | undefined;
  const call = vi
    .fn<(name: string, args: Record<string, unknown>) => Promise<unknown>>()
    .mockImplementation((name, args) => {
      if (name === 'get_assessment')
        return Promise.resolve(
          questionnaire(
            trackSchema.parse(args.track),
            args.context === undefined ? undefined : personalizationSchema.parse(args.context),
            args.rubricVersion === undefined
              ? undefined
              : rubricVersionSchema.parse(args.rubricVersion),
          ),
        );
      if (name === 'evaluate_assessment')
        return Promise.resolve(evaluate(assessmentSchema.parse(args.assessment)));
      return Promise.resolve(saved());
    });
  const bridge: Bridge = {
    embedded,
    download: vi.fn().mockResolvedValue(undefined),
    clear: vi.fn().mockResolvedValue(undefined),
    call: async (name, args) => parseToolOutput(name, await call(name, args)),
    event: vi.fn().mockResolvedValue(undefined),
    connect: vi.fn().mockResolvedValue(undefined),
    remember: vi.fn().mockResolvedValue(undefined),
    message: vi.fn().mockResolvedValue(undefined),
    subscribe: (fn) => {
      listener = fn;
      return () => {
        listener = undefined;
      };
    },
  };
  render(<AssessmentApp bridge={bridge} />);
  return {
    bridge,
    call,
    notify: (view: AppView) => {
      act(() => {
        listener?.(view);
      });
    },
  };
}
async function click(name: string | RegExp) {
  fireEvent.click(await screen.findByRole('button', { name }));
  await waitFor(() => {
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');
  });
}
async function complete(unknown = false) {
  await click('Skip confidence question');
  for (let index = 0; index < 6; index++) {
    if (unknown) await click("I'm not sure");
    else {
      const buttons = screen.getAllByRole('button');
      const choice = buttons[2];
      if (!choice) throw new Error('Missing answer');
      fireEvent.click(choice);
      await waitFor(() => {
        expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');
      });
    }
  }
  await click('Skip confidence question');
  await click('See my action plan');
}
describe('readiness interface', () => {
  it('keeps historical questions and scoring together when removing context and restarting', async () => {
    const { notify, call, bridge } = setup();
    const context = personalizationSchema.parse({ confirmed: true, workflow: 'coding' });
    const input = assessment({ rubricVersion: '2026-10-v1', context });
    notify({
      assessment: input,
      questionnaire: questionnaire('personal', context, input.rubricVersion),
      result: evaluate(input),
    });
    await click('Use general questions');
    expect(call).toHaveBeenCalledWith('get_assessment', {
      track: 'personal',
      rubricVersion: input.rubricVersion,
    });
    fireEvent.click(screen.getByText('Why this result?'));
    await click('Start a fresh assessment');
    expect(bridge.remember).toHaveBeenLastCalledWith(
      expect.objectContaining({
        assessment: { track: 'personal', rubricVersion: input.rubricVersion, answers: {} },
        questionnaire: questionnaire('personal', undefined, input.rubricVersion),
        result: null,
      }),
    );
  });
  it('automatically saves completion once, retains the result on failure and reuses the key on retry', async () => {
    const { call, notify } = setup();
    const input = assessment({ confidenceAfter: 4 });
    notify({ assessment: input, questionnaire: questionnaire('personal'), result: null });
    call.mockResolvedValueOnce(evaluate(input)).mockRejectedValueOnce(new Error('offline'));
    const finish = screen.getByRole('button', { name: 'See my action plan' });
    act(() => {
      fireEvent.click(finish);
      fireEvent.click(finish);
    });
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('automatic saving did not finish');
    });
    expect(screen.getByRole('heading', { name: 'Building' })).toBeVisible();
    expect(call.mock.calls.filter(([name]) => name === 'evaluate_assessment')).toHaveLength(1);
    const first = call.mock.calls.find(([name]) => name === 'save_assessment');
    await click('Save full answers and plan');
    expect(call.mock.calls.filter(([name]) => name === 'save_assessment').at(-1)).toEqual(first);
    expect(screen.getByRole('status')).toHaveTextContent('have been saved');
  });
  it('ignores a failed automatic save after a newer host view and erases local guest drafts on deletion', async () => {
    const { call, notify, bridge } = setup(true);
    const input = assessment({ confidenceAfter: 4 });
    const pending = deferred();
    notify({ assessment: input, questionnaire: questionnaire('personal'), result: null });
    call.mockResolvedValueOnce(evaluate(input)).mockReturnValueOnce(pending.promise);
    fireEvent.click(screen.getByRole('button', { name: 'See my action plan' }));
    await waitFor(() => {
      expect(call.mock.calls.some(([name]) => name === 'save_assessment')).toBe(true);
    });
    bridge.guestData = () => Promise.resolve({ assessments: [] });
    bridge.guestKey = () => 'a'.repeat(64);
    bridge.restoreGuestKey = () => undefined;
    bridge.deleteGuestData = () => Promise.resolve();
    notify({
      screen: 'privacy',
      accountUrl: 'https://ai.example.com/account',
      privacyUrl: 'https://ai.example.com/privacy',
      supportUrl: 'https://ai.example.com/support',
    });
    fireEvent.click(screen.getByText('Guest results & recovery'));
    fireEvent.change(screen.getByLabelText('Type delete to delete guest results'), {
      target: { value: 'delete' },
    });
    act(() => {
      fireEvent.click(screen.getByText('Delete guest results permanently'));
    });
    await act(async () => {
      pending.reject(new Error('old failure'));
      await pending.promise.catch(() => undefined);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await click('Back to assessment');
    expect(screen.getByRole('heading', { name: 'Where would you like to start?' })).toBeVisible();
  });

  it.each(['success', 'failure'] as const)(
    'ignores an older questionnaire %s without clearing a newer screen or its pending save',
    async (outcome) => {
      const { call, notify, bridge } = setup(true);
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Assess myself' })).toBeEnabled(),
      );
      const questionRequest = deferred();
      const saveRequest = deferred();
      call.mockReturnValueOnce(questionRequest.promise).mockReturnValueOnce(saveRequest.promise);
      fireEvent.click(screen.getByRole('button', { name: 'Assess myself' }));
      const company = assessment({ track: 'company' });
      notify({
        assessment: company,
        questionnaire: questionnaire('company'),
        result: evaluate(company),
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save full answers and plan' }));
      await act(async () => {
        if (outcome === 'success') questionRequest.resolve(questionnaire('personal'));
        else questionRequest.reject(new Error('Old request failed'));
        await questionRequest.promise.catch(() => undefined);
      });
      expect(screen.getByText('Based on one person’s answers.')).toBeVisible();
      expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(bridge.remember).not.toHaveBeenCalled();
      await act(async () => {
        saveRequest.resolve(saved());
        await saveRequest.promise;
      });
      expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');
      expect(screen.getByRole('status')).toHaveTextContent('have been saved');
    },
  );
  it('discards a pending evaluation when newer answers arrive from the host', async () => {
    const { call, notify, bridge } = setup(true);
    const original = assessment({ confidenceAfter: 3 });
    notify({ assessment: original, questionnaire: questionnaire('personal'), result: null });
    const request = deferred();
    call.mockReturnValueOnce(request.promise);
    fireEvent.click(screen.getByRole('button', { name: 'See my action plan' }));
    const corrected = assessment({ answers: { use: '3', prompting: '1' } });
    notify({ assessment: corrected, questionnaire: questionnaire('personal'), result: null });
    await act(async () => {
      request.resolve(evaluate(original));
      await request.promise;
    });
    expect(screen.getByText('Question 3 of 6')).toBeVisible();
    expect(bridge.remember).not.toHaveBeenCalled();
    await click('I check important claims against reliable sources');
    expect(vi.mocked(bridge.remember).mock.calls.at(-1)?.[0].assessment.answers).toEqual({
      use: '3',
      prompting: '1',
      checking: '2',
    });
  });
  it('locks task editing during evaluation and enables it again after failure', async () => {
    const { call, notify } = setup();
    const original = assessment({ confidenceAfter: 3, painPoint: 'Original task' });
    notify({ assessment: original, questionnaire: questionnaire('personal'), result: null });
    const request = deferred();
    call.mockReturnValueOnce(request.promise);
    fireEvent.click(screen.getByRole('button', { name: 'See my action plan' }));
    expect(screen.getByLabelText('Your task (optional)')).toBeDisabled();
    await act(async () => {
      request.reject(new Error('Unavailable'));
      await request.promise.catch(() => undefined);
    });
    expect(screen.getByLabelText('Your task (optional)')).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Your task (optional)'), {
      target: { value: 'Updated task' },
    });
    await click('See my action plan');
    await click('Save full answers and plan');
    expect(call.mock.calls.at(-1)?.[0]).toBe('save_assessment');
    expect(assessmentSchema.parse(call.mock.calls.at(-1)?.[1].assessment).painPoint).toBe(
      'Updated task',
    );
  });
  it('resumes after explicit answers when corrected context arrives, without filling missing answers', () => {
    const { notify, call } = setup(true);
    const context = personalizationSchema.parse({ confirmed: true, workflow: 'coding' });
    const partial = { ...assessment({ answers: { use: '3', prompting: '2' } }), context };
    notify({
      assessment: partial,
      questionnaire: questionnaire('personal', context),
      result: null,
    });
    expect(
      screen.getByRole('heading', { name: 'How do you check AI-generated code suggestions?' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Question 3 of 6')).toBeInTheDocument();
    expect(call).not.toHaveBeenCalled();
    const full = { ...assessment(), context };
    notify({ assessment: full, questionnaire: questionnaire('personal', context), result: null });
    expect(screen.getByRole('button', { name: 'Skip confidence question' })).toBeInTheDocument();
    notify({
      assessment: { ...full, confidenceAfter: 3 },
      questionnaire: questionnaire('personal', context),
      result: null,
    });
    expect(screen.getByRole('button', { name: 'See my action plan' })).toBeInTheDocument();
  });

  it('advances locally and preserves rapid answers and back navigation while host sync is pending', async () => {
    const { notify, bridge, call } = setup(true);
    vi.mocked(bridge.remember).mockImplementation(() => new Promise<void>(() => undefined));
    notify({
      assessment: assessment({ answers: {} }),
      questionnaire: questionnaire('personal'),
      result: null,
    });
    await click(/^3 of 5/);
    await click('I have tried a few things');
    await click('I include context and refine the answer');
    expect(screen.getByRole('heading', { name: 'How do you check an AI answer?' })).toHaveFocus();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');
    await click('Back');
    expect(
      screen.getByRole('button', { name: 'I include context and refine the answer' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await click('Back');
    expect(screen.getByRole('button', { name: 'I have tried a few things' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(vi.mocked(bridge.remember).mock.calls.at(-1)?.[0].assessment).toMatchObject({
      confidenceBefore: 3,
      answers: { use: '1', prompting: '2' },
    });
    expect(call).not.toHaveBeenCalled();
  });
  it('keeps local answering usable when the optional host state update fails', async () => {
    const { notify, bridge } = setup(true);
    vi.mocked(bridge.remember).mockRejectedValue(new Error('Host unavailable'));
    notify({
      assessment: assessment({ answers: {} }),
      questionnaire: questionnaire('personal'),
      result: null,
    });
    await click('Skip confidence question');
    await click('I have tried a few things');
    expect(screen.getByRole('heading', { name: 'How do you ask AI for help?' })).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('uses confirmed context from the native fallback and lets guests remove it without losing answers', async () => {
    const { notify, call, bridge } = setup(true);
    const context = personalizationSchema.parse({
      confirmed: true,
      role: 'Developer',
      workflow: 'coding',
    });
    notify({ screen: 'welcome', context });
    await click(/^Assess myself/);
    expect(call).toHaveBeenCalledWith('get_assessment', { track: 'personal', context });
    await click('Skip confidence question');
    expect(
      screen.getByRole('heading', {
        name: 'How often do you use AI for writing and reviewing code?',
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Need a hint?')).toBeInTheDocument();
    expect(screen.getByText(/write a small function/)).toBeInTheDocument();
    await click('I have tried a few things');
    fireEvent.click(screen.getByText('Personalised for you'));
    await click('Use general questions');
    expect(screen.queryByText('Personalised for you')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'How do you ask AI for help?' }),
    ).toBeInTheDocument();
    expect(vi.mocked(bridge.remember).mock.calls.at(-1)?.[0].assessment.answers).toEqual({
      use: '1',
    });
    expect(call.mock.calls.some(([name]) => name === 'save_assessment')).toBe(false);
  });
  it('discloses saved context, preserves the score when removing it, and retains personalised reassessments', async () => {
    const { notify, call } = setup(true);
    const context = personalizationSchema.parse({
      confirmed: true,
      role: 'Operations lead',
      industry: 'Retail',
      companySize: '11–50',
      tools: ['ChatGPT', 'Copilot'],
      goal: 'Improve weekly reporting',
      workflow: 'analysis',
      explanationStyle: 'practical',
    });
    const input = { ...assessment(), context };
    notify({
      assessment: input,
      questionnaire: questionnaire('personal', context),
      result: evaluate(input),
    });
    expect(screen.getByText(/Your confirmed professional context is included/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Personalised for you'));
    for (const label of [
      'Role',
      'Industry',
      'Team size',
      'Tools to discuss',
      'Goal',
      'Workflow',
      'Explanation style',
    ])
      expect(screen.getByText(label)).toBeInTheDocument();
    await click('Save full answers and plan');
    expect(call).toHaveBeenCalledWith(
      'save_assessment',
      expect.objectContaining({ assessment: input, consent: true }),
    );
    await click('Use general questions');
    expect(screen.getByRole('heading', { name: /^Building$/ })).toBeInTheDocument();
    expect(
      screen.queryByText(/Your confirmed professional context is included/),
    ).not.toBeInTheDocument();
    await click('Save full answers and plan');
    expect(
      call.mock.calls.filter(([name]) => name === 'save_assessment').at(-1)?.[1].assessment,
    ).toEqual(assessment());
    notify({
      assessment: input,
      questionnaire: questionnaire('personal', context),
      result: evaluate(input),
    });
    await click('View complete plan');
    fireEvent.click(screen.getByText('Why this result?'));
    await click('Start a fresh assessment');
    expect(screen.getByText('Personalised for you')).toBeInTheDocument();
  });

  it('opens the welcome choices from a native-form fallback without account side effects', () => {
    const { notify, call } = setup(true);
    notify({
      assessment: assessment(),
      questionnaire: questionnaire('personal'),
      result: evaluate(assessment()),
    });
    notify({ screen: 'welcome' });
    expect(screen.getByRole('button', { name: /^Assess myself/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Assess my company/ })).toBeInTheDocument();
    expect(call).not.toHaveBeenCalled();
  });

  it('expands and collapses complete results locally without host requests', async () => {
    const { bridge, notify, call } = setup(true);
    notify({
      assessment: assessment(),
      questionnaire: questionnaire('personal'),
      result: evaluate(assessment()),
    });
    expect(screen.queryByText('Try it with a useful task')).not.toBeInTheDocument();
    await click('View complete plan');
    expect(screen.getByText('Try it with a useful task')).toBeInTheDocument();
    await click('Show less');
    expect(screen.queryByText('Try it with a useful task')).not.toBeInTheDocument();
    await click('View complete plan');
    expect(screen.getByText('Try it with a useful task')).toBeInTheDocument();
    expect(call).not.toHaveBeenCalled();
    expect(bridge.message).not.toHaveBeenCalled();
    expect(bridge.remember).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('changes tracks without losing unfinished answers or tasks or requesting fullscreen', async () => {
    const { call } = setup();
    await click(/^Assess myself/);
    await click('Skip confidence question');
    await click('I have tried a few things');
    await click('Change assessment');
    await click(/^Assess my company/);
    expect(screen.getByText('Company assessment')).toBeInTheDocument();
    await click('Change assessment');
    await click(/^Assess myself/);
    expect(screen.getByText('Question 2 of 6')).toBeInTheDocument();
    await click('Back');
    expect(screen.getByRole('button', { name: 'I have tried a few things' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    for (let index = 0; index < 6; index++) await click('Skip this question');
    await click('Skip confidence question');
    fireEvent.change(screen.getByLabelText('Your task (optional)'), {
      target: { value: 'Plan a fictional workshop' },
    });
    await click('Change assessment');
    await click(/^Assess my company/);
    await click('Change assessment');
    await click(/^Assess myself/);
    expect(screen.getByLabelText('Your task (optional)')).toHaveValue('Plan a fictional workshop');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(call).not.toHaveBeenCalledWith('save_assessment', expect.anything());
  });
  it('opens saved assessments from history, keeps errors recoverable and returns to the shared start screen', async () => {
    const { notify, call } = setup(true);
    const summaries = [
      {
        id,
        createdAt: saved().createdAt,
        track: 'personal' as const,
        stage: 'Building' as const,
        rubricVersion: 'v1',
      },
      {
        id: secondId,
        createdAt: saved().createdAt,
        track: 'company' as const,
        stage: null,
        rubricVersion: 'v1',
      },
    ];
    notify({ screen: 'history', assessments: summaries });
    expect(screen.getByRole('heading', { name: 'Your saved assessments' })).toHaveFocus();
    expect(
      screen.getByRole('button', { name: /Company assessment · Starter guidance/ }),
    ).toBeInTheDocument();
    call.mockRejectedValueOnce(new Error('offline'));
    await click(/Personal assessment · Building/);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your saved assessments' })).toBeInTheDocument();
    call.mockResolvedValueOnce(saved());
    await click(/Personal assessment · Building/);
    expect(call).toHaveBeenLastCalledWith('get_saved_assessment', { id });
    expect(screen.getByRole('heading', { name: 'Building' })).toHaveFocus();
    await click('View complete plan');
    expect(screen.getByText('Full saved answers')).toBeInTheDocument();
    call.mockResolvedValueOnce({ assessments: [] });
    await click('My saved assessments');
    expect(call).toHaveBeenLastCalledWith('list_assessments', {});
    expect(screen.getByText(/You have no saved assessments yet/)).toBeInTheDocument();
    await click('Start an assessment');
    expect(
      screen.getByRole('heading', { name: 'Where would you like to start?' }),
    ).toBeInTheDocument();
  });
  it('shows saved answers, confidence and context as readable details instead of raw JSON', () => {
    const { notify } = setup();
    const input = assessment({
      painPoint: 'Draft a fictional workshop agenda',
      confidenceBefore: 2,
      confidenceAfter: 4,
      context: {
        confirmed: true,
        role: 'Developer & designer',
        tools: ['ChatGPT'],
        workflow: 'coding',
      },
    });
    notify({ screen: 'saved', record: saved({ assessment: input, result: evaluate(input) }) });
    fireEvent.click(screen.getByText('Full saved answers'));
    expect(screen.getByText('Draft a fictional workshop agenda', { exact: true })).toBeVisible();
    expect(screen.getByText('2 / 4', { exact: true })).toBeVisible();
    expect(screen.getByText('Developer & designer', { exact: true })).toBeVisible();
    expect(screen.getByText('ChatGPT', { exact: true })).toBeVisible();
    expect(document.querySelector('pre')).toBeNull();
  });
  it('renders company starter records and action receipts without mutating data', () => {
    const { notify, call } = setup(true);
    const input = assessment({ track: 'company', answers: {} });
    notify({ screen: 'saved', record: saved({ assessment: input, result: evaluate(input) }) });
    expect(screen.getByRole('heading', { name: 'Your starting point' })).toBeInTheDocument();
    expect(screen.getByText('Based on one person’s answers.')).toBeInTheDocument();
    expect(screen.getByText(/Company assessment · Saved/)).toBeInTheDocument();
    for (const action of ['saved', 'assessment_deleted', 'account_deleted'] as const) {
      notify({ screen: 'receipt', action });
      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
      expect(screen.queryByRole('button', { name: 'My saved assessments' }) !== null).toBe(
        action !== 'account_deleted',
      );
    }
    expect(call).not.toHaveBeenCalled();
    notify({ assessment: input, questionnaire: questionnaire('company'), result: null });
    expect(
      screen.getByRole('heading', { name: 'How confident do you feel using AI?' }),
    ).toBeInTheDocument();
  });
  it('completes both tracks as a guest, shows useful results, and preserves the first track', async () => {
    const { call } = setup();
    await click(/^Assess myself/);
    await complete();
    expect(screen.getByRole('heading', { name: 'Building' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your next 30 days' })).toBeInTheDocument();
    expect(screen.getByText('Your foundations')).toBeInTheDocument();
    await click('Save full answers and plan');
    expect(screen.getByRole('status')).toHaveTextContent('saved');
    expect(call.mock.calls.find(([name]) => name === 'save_assessment')?.[1]).toMatchObject({
      consent: true,
    });
    await click('Choose another assessment');
    await click(/^Assess my company/);
    await complete(true);
    expect(screen.getByText('Based on one person’s answers.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your starting point' })).toBeInTheDocument();
    await click('Choose another assessment');
    await click(/^Assess myself/);
    expect(screen.getByRole('heading', { name: 'Building' })).toBeInTheDocument();
    fireEvent.click(screen.getByText('Why this result?'));
    await click('Start a fresh assessment');
    expect(
      screen.getByRole('heading', { name: 'How confident do you feel using AI?' }),
    ).toBeInTheDocument();
  });
  it('supports confidence, back navigation, optional task input, edits and reassessment', async () => {
    const { call } = setup();
    await click(/^Assess myself/);
    await click(/^2 of 5/);
    await click('Back');
    await click(/^3 of 5/);
    for (let index = 0; index < 6; index++) await click('Skip this question');
    await click(/^5 of 5/);
    fireEvent.change(screen.getByLabelText('Your task (optional)'), {
      target: { value: 'Summarise public research' },
    });
    await click('See my action plan');
    expect(screen.getByText(/Summarise public research/)).toBeInTheDocument();
    expect(screen.getByText(/Confidence: 3\/5 before/)).toBeInTheDocument();
    await click('Review and edit answers');
    expect(
      screen.getByRole('heading', { name: 'How often do you use generative AI?' }),
    ).toBeInTheDocument();
    await click('I use it regularly for useful tasks');
    await click('Back');
    expect(
      screen.getByRole('button', { name: 'I use it regularly for useful tasks' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(call.mock.calls.find(([name]) => name === 'evaluate_assessment')?.[1]).toMatchObject({
      assessment: { painPoint: 'Summarise public research' },
    });
  });
  it('uses the native conversation in the embedded experience and accepts updated conversational state', async () => {
    const { notify } = setup(true);
    const initial = {
      assessment: assessment({ painPoint: 'Public agendas' }),
      questionnaire: questionnaire('personal'),
      result: null,
    };
    notify(initial);
    await click('Skip confidence question');
    await click('See my action plan');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByText(/Public agendas/)).not.toBeInTheDocument();
    await click('View complete plan');
    expect(screen.getByText(/Public agendas/)).toBeInTheDocument();
    await click('Show less');
    expect(screen.queryByText(/Public agendas/)).not.toBeInTheDocument();
    const updated = {
      ...initial,
      assessment: assessment({ track: 'company' }),
      questionnaire: questionnaire('company'),
      result: evaluate(assessment({ track: 'company' })),
    };
    notify(updated);
    expect(screen.getByText('Based on one person’s answers.')).toBeInTheDocument();
  });
  it('keeps answers after tool failures and reuses save keys on retry', async () => {
    const { call, notify } = setup();
    notify({
      assessment: assessment(),
      questionnaire: questionnaire('personal'),
      result: evaluate(assessment()),
    });
    call.mockRejectedValueOnce(new Error('network'));
    await click('Save full answers and plan');
    expect(screen.getByRole('alert')).toHaveTextContent('answers are still here');
    const first = z.object({ idempotencyKey: z.string() }).parse(call.mock.calls[0]?.[1]);
    await click('Save full answers and plan');
    expect(call.mock.calls[1]?.[1]).toHaveProperty('idempotencyKey', first.idempotencyKey);
  });
  it('shows a clear connection failure', async () => {
    const bridge: Bridge = {
      embedded: true,
      call: vi.fn(),
      remember: vi.fn(),
      message: vi.fn(),
      subscribe: () => () => undefined,
      connect: vi.fn().mockRejectedValue(new Error('disconnected')),
    };
    render(<AssessmentApp bridge={bridge} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('connection did not finish');
  });
  it('keeps save keys attached to each track and preserves retry identity after switching', async () => {
    const { call } = setup();
    await click(/^Assess myself/);
    await complete();
    await click('Save full answers and plan');
    await click('Choose another assessment');
    await click(/^Assess my company/);
    await complete();
    await click('Save full answers and plan');
    await click('Choose another assessment');
    await click(/^Assess myself/);
    await click('Save full answers and plan');
    const saves = call.mock.calls.filter(([name]) => name === 'save_assessment');
    expect(saves[4]?.[1].idempotencyKey).toBe(saves[0]?.[1].idempotencyKey);
    expect(saves[4]?.[1].idempotencyKey).not.toBe(saves[2]?.[1].idempotencyKey);
  });
  it('retains a host-rendered result across tracks and assigns edited host answers a new save key', async () => {
    const { call, notify, bridge } = setup(true);
    const initial = {
      assessment: assessment(),
      questionnaire: questionnaire('personal'),
      result: evaluate(assessment()),
    };
    notify(initial);
    await click('Save full answers and plan');
    await click('Choose another assessment');
    await click(/^Assess my company/);
    await complete();
    await click('Choose another assessment');
    await click(/^Assess myself/);
    expect(screen.getByRole('heading', { name: 'Building' })).toBeInTheDocument();
    expect(bridge.remember).toHaveBeenLastCalledWith(initial);
    notify({ ...initial, assessment: assessment({ painPoint: 'New goal' }) });
    await click('Save full answers and plan');
    const saves = call.mock.calls.filter(([name]) => name === 'save_assessment');
    expect(saves[1]?.[1].idempotencyKey).not.toBe(saves[0]?.[1].idempotencyKey);
  });
  it('removes a cleared optional task from evaluation and subsequent saving', async () => {
    const { call } = setup();
    await click(/^Assess myself/);
    await click('Skip confidence question');
    for (let index = 0; index < 6; index++) await click('Skip this question');
    await click('Skip confidence question');
    fireEvent.change(screen.getByLabelText('Your task (optional)'), {
      target: { value: 'Public business goal' },
    });
    await click('See my action plan');
    await click('Review and edit answers');
    for (let index = 0; index < 6; index++) await click('Skip this question');
    await click('Skip confidence question');
    fireEvent.change(screen.getByLabelText('Your task (optional)'), { target: { value: '' } });
    await click('See my action plan');
    await click('Save full answers and plan');
    const evaluations = call.mock.calls.filter(([name]) => name === 'evaluate_assessment');
    expect(evaluations[1]?.[1].assessment).not.toHaveProperty('painPoint');
    expect(
      call.mock.calls.filter(([name]) => name === 'save_assessment').at(-1)?.[1].assessment,
    ).not.toHaveProperty('painPoint');
  });
  it('retains an unfinished task when going back and forward', async () => {
    setup();
    await click(/^Assess myself/);
    await click('Skip confidence question');
    for (let index = 0; index < 6; index++) await click('Skip this question');
    await click('Skip confidence question');
    fireEvent.change(screen.getByLabelText('Your task (optional)'), {
      target: { value: 'Public report' },
    });
    await click('Back');
    await click('Skip confidence question');
    expect(screen.getByLabelText('Your task (optional)')).toHaveValue('Public report');
  });
});

describe('privacy and account controls', () => {
  const privacy = {
    screen: 'privacy' as const,
    accountUrl: 'https://ai.example.com/account',
    privacyUrl: 'https://ai.example.com/privacy',
    supportUrl: 'https://ai.example.com/support',
  };
  it('clears a newer draft and its pending request when an earlier deletion succeeds', async () => {
    const { call, notify, bridge } = setup(true);
    notify(privacy);
    fireEvent.click(screen.getByText('Delete my account permanently', { selector: 'summary' }));
    const input = screen.getByLabelText('Type delete to confirm');
    fireEvent.change(input, { target: { value: 'delete' } });
    const deletion = deferred();
    const questions = deferred();
    call.mockReturnValueOnce(deletion.promise).mockReturnValueOnce(questions.promise);
    fireEvent.submit(input.closest('form') ?? input);
    notify({ screen: 'welcome' });
    fireEvent.click(screen.getByRole('button', { name: 'Assess myself' }));
    await act(async () => {
      deletion.resolve({ status: 'complete' });
      await deletion.promise;
    });
    expect(bridge.clear).toHaveBeenCalledOnce();
    await act(async () => {
      questions.resolve(questionnaire('personal'));
      await questions.promise;
    });
    expect(screen.getByRole('heading', { name: 'AI Ireland account data deleted' })).toBeVisible();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');
    expect(bridge.remember).not.toHaveBeenCalled();
    await click('Start an assessment');
    await click('Assess myself');
    expect(call.mock.calls.filter(([name]) => name === 'get_assessment')).toHaveLength(2);
  });
  it('opens the GDPR screen without saving, downloads privately and preserves a draft on return', async () => {
    const { call, bridge } = setup(true);
    await click('Assess myself');
    await click('Skip confidence question');
    await click('I use it regularly for useful tasks');
    call.mockResolvedValueOnce({ view: privacy, answers: [], sources: [] });
    await click('Privacy & my data');
    expect(screen.getByRole('heading', { name: 'Privacy & my data' })).toHaveFocus();
    expect(screen.getByText('What rights do I have under GDPR?')).toBeInTheDocument();
    await click('Download all my data');
    expect(bridge.download).toHaveBeenCalledOnce();
    await click('Back to assessment');
    expect(screen.getByRole('heading', { name: 'How do you ask AI for help?' })).toBeVisible();
  });
  it.each(['complete', 'pending'] as const)(
    'requires typing delete and clears local drafts after %s deletion',
    async (status) => {
      const { call, bridge, notify } = setup(true);
      await click('Assess myself');
      await click('Skip confidence question');
      await click('I use it regularly for useful tasks');
      notify(privacy);
      fireEvent.click(screen.getByText('Delete my account permanently', { selector: 'summary' }));
      const button = screen.getByRole('button', { name: 'Delete my account permanently' });
      expect(button).toBeDisabled();
      const input = screen.getByLabelText('Type delete to confirm');
      for (const invalid of ['DELETE', ' delete', 'delete ']) {
        fireEvent.change(input, { target: { value: invalid } });
        expect(button).toBeDisabled();
      }
      fireEvent.change(input, { target: { value: 'delete' } });
      expect(button).toBeEnabled();
      call.mockResolvedValueOnce({ status });
      fireEvent.submit(input.closest('form') ?? input);
      await waitFor(() => {
        expect(bridge.clear).toHaveBeenCalledOnce();
      });
      expect(call).toHaveBeenLastCalledWith('delete_account', { confirmation: 'delete' });
      expect(
        screen.getByRole('heading', {
          name:
            status === 'complete'
              ? 'AI Ireland account data deleted'
              : 'Account deletion is in progress',
        }),
      ).toBeVisible();
      await click('Start an assessment');
      await click('Assess myself');
      await click('Skip confidence question');
      expect(
        screen.getByRole('heading', { name: 'How often do you use generative AI?' }),
      ).toBeVisible();
    },
  );
  it('provides authenticated browser controls for guests and keeps failures honest', async () => {
    const { call, bridge, notify } = setup(true);
    notify(privacy);
    delete bridge.download;
    notify({ ...privacy });
    expect(screen.queryByRole('button', { name: 'Download all my data' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Download in browser/ })).toBeVisible();
    bridge.download = vi.fn().mockRejectedValue(new Error('cancelled'));
    notify({ ...privacy });
    await click('Download all my data');
    expect(screen.getByRole('alert')).toBeVisible();
    fireEvent.click(screen.getByText('Delete my account permanently', { selector: 'summary' }));
    const input = screen.getByLabelText('Type delete to confirm');
    fireEvent.submit(input.closest('form') ?? input);
    expect(call).not.toHaveBeenCalledWith('delete_account', expect.anything());
    fireEvent.change(input, { target: { value: 'delete' } });
    call.mockRejectedValueOnce(new Error('unauthorized'));
    fireEvent.submit(input.closest('form') ?? input);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeVisible();
    });
    expect(bridge.clear).not.toHaveBeenCalled();
  });
  it('offers a website account link in a standalone guest preview', () => {
    const { notify } = setup();
    notify(privacy);
    expect(screen.getByRole('link', { name: 'Sign in to delete your account' })).toHaveAttribute(
      'href',
      privacy.accountUrl,
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download all my data' })).not.toBeInTheDocument();
  });
});

describe('component review regressions', () => {
  const privacy = {
    screen: 'privacy' as const,
    accountUrl: 'https://ai.example.com/account',
    privacyUrl: 'https://ai.example.com/privacy',
    supportUrl: 'https://ai.example.com/support',
  };
  it('honours preferences without reading history or saving, and keeps both tracks available', async () => {
    const { bridge, notify, call } = setup(true);
    bridge.preferences = () => ({ preferredTrack: 'company', includeConfidence: false });
    notify({ screen: 'welcome' });
    const preferred = screen.getByRole('button', { name: /Assess my company/ });
    expect(preferred).toHaveClass('preferred');
    expect(document.querySelector('.track-grid button')).toBe(preferred);
    expect(screen.getByRole('button', { name: 'Assess myself' })).toBeVisible();
    expect(screen.queryByRole('img', { name: 'AI Ireland' })).not.toBeInTheDocument();
    await click(/Assess my company/);
    expect(screen.getByText('Question 1 of 6')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Skip confidence question' }),
    ).not.toBeInTheDocument();
    for (let i = 0; i < 6; i++)
      fireEvent.click(document.querySelector('.choices button') ?? screen.getByRole('main'));
    expect(screen.getByRole('button', { name: 'See my action plan' })).toBeVisible();
    await click('Back');
    expect(screen.getByText('Question 6 of 6')).toBeVisible();
    fireEvent.click(document.querySelector('.choices button') ?? screen.getByRole('main'));
    await click('See my action plan');
    fireEvent.click(screen.getByText('Why this result?'));
    await click('Start a fresh assessment');
    expect(screen.getByText('Question 1 of 6')).toBeVisible();
    expect(call.mock.calls.map(([name]) => name)).toEqual([
      'get_assessment',
      'evaluate_assessment',
      'save_assessment',
    ]);
    notify({ assessment: assessment(), questionnaire: questionnaire('personal'), result: null });
    expect(screen.getByRole('button', { name: 'See my action plan' })).toBeVisible();
  });
  it.each(['saved', 'history'] as const)(
    'returns from privacy to the exact %s screen',
    async (screenName) => {
      const { notify, call } = setup(true);
      const before: AppView =
        screenName === 'saved'
          ? { screen: 'saved', record: saved() }
          : {
              screen: 'history',
              assessments: [
                {
                  id,
                  createdAt: saved().createdAt,
                  track: 'personal',
                  stage: 'Building',
                  rubricVersion: assessment().rubricVersion,
                },
              ],
            };
      notify(before);
      call.mockResolvedValueOnce({ view: privacy, answers: [], sources: [] });
      await click('Privacy & my data');
      await click('Back');
      expect(
        screen.getByRole('heading', {
          name: screenName === 'saved' ? 'Building' : 'Your saved assessments',
        }),
      ).toHaveFocus();
      if (screenName === 'saved')
        expect(screen.getByText(/Personal assessment · Saved/)).toBeVisible();
      expect(call).toHaveBeenCalledTimes(1);
    },
  );
  it('offers account connection only after an authentication challenge and never saves automatically', async () => {
    const { notify, call, bridge } = setup(true);
    const { AccountConnectionError } = await import('../../apps/ui/src/bridge');
    notify({
      assessment: assessment(),
      questionnaire: questionnaire('personal'),
      result: evaluate(assessment()),
    });
    call.mockRejectedValueOnce(new AccountConnectionError('needs account'));
    await click('Save full answers and plan');
    expect(screen.getByRole('alert')).toHaveTextContent('Connect your AI Ireland account');
    expect(screen.getByRole('heading', { name: 'Building' })).toBeVisible();
    await click('Connect account in ChatGPT');
    expect(bridge.message).toHaveBeenCalledWith(
      expect.stringContaining('Do not save anything until I choose Save again'),
    );
    expect(call).toHaveBeenCalledTimes(1);
    vi.mocked(bridge.message).mockRejectedValueOnce(new Error('offline'));
    await click('Connect account in ChatGPT');
    expect(screen.getByRole('alert')).toHaveTextContent('Use the AI Ireland app connection');
    call.mockResolvedValueOnce(saved());
    await click('Save full answers and plan');
    expect(call.mock.calls[0]?.[1].idempotencyKey).toBe(call.mock.calls[1]?.[1].idempotencyKey);
  });
  it('keeps loading and retry feedback at the initiating control without a misleading sign-in instruction', async () => {
    const { call } = setup(true);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Assess myself' })).toBeEnabled(),
    );
    let reject: (reason: Error) => void = () => undefined;
    call.mockImplementationOnce(
      () =>
        new Promise((_, no) => {
          reject = no;
        }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Assess myself' }));
    expect(screen.getByRole('status')).toHaveTextContent('Opening…');
    await act(async () => {
      reject(new Error('offline'));
      await Promise.resolve();
    });
    expect(screen.getByRole('alert')).toHaveTextContent('We could not load your questions');
    expect(screen.getByRole('alert')).not.toHaveTextContent(/account|sign.in/i);
    expect(screen.getByRole('alert').previousElementSibling).toHaveClass('track-grid');
    await click('Assess myself');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('shows plain deletion receipts with honest retention details available on request', () => {
    const { notify } = setup(true);
    for (const action of ['account_deleted', 'account_deletion_pending'] as const) {
      notify({ screen: 'receipt', action });
      expect(screen.getByRole('status')).not.toHaveTextContent(/provider|security marker/i);
      fireEvent.click(screen.getByText('What happens to my data?'));
      expect(screen.getByText(/Recovery copies can retain deleted data/)).toBeVisible();
    }
  });
});

it('keeps question utilities in one toolbar with labelled icons and inline help', async () => {
  const { call, notify } = setup(true);
  notify({
    assessment: assessment({ answers: { use: '2' } }),
    questionnaire: questionnaire('personal'),
    result: null,
  });
  const nav = screen.getByRole('navigation', { name: 'Assessment navigation' });
  for (const name of [
    'Back',
    'Change assessment',
    'Need a hint?',
    'Skip this question',
    'Privacy & my data',
  ]) {
    expect(screen.getByRole('button', { name }).closest('nav')).toBe(nav);
  }
  expect(screen.getByRole('button', { name: 'Skip this question' })).toHaveTextContent('');
  expect(screen.getByRole('button', { name: 'Privacy & my data' })).toHaveTextContent('');
  const help = screen.getByRole('button', { name: 'Need a hint?' });
  expect(help).toHaveAttribute('aria-expanded', 'false');
  await click('Need a hint?');
  expect(help).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('complementary', { name: 'Question guidance' })).toBeVisible();
  await click('Need a hint?');
  expect(help).toHaveAttribute('aria-expanded', 'false');
  await click('Need a hint?');
  await click('Skip this question');
  expect(screen.getByRole('button', { name: 'Need a hint?' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await click('Back');
  expect(screen.getByText('Question 2 of 6')).toBeVisible();
  expect(call).not.toHaveBeenCalled();
});

it.each([
  [180, '2_to_5m'],
  [420, '5_to_10m'],
  [700, 'over_10m'],
] as const)(
  'records only the coarse completion duration for %s seconds',
  async (seconds, duration) => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
    const { bridge } = setup();
    await click('Assess myself');
    clock.mockReturnValue(1000 + seconds * 1000);
    await complete();
    expect(bridge.event).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'completed', duration }),
    );
  },
);

it('coalesces duplicate save clicks before React commits the pending state', async () => {
  const { call, notify } = setup(true);
  notify({
    assessment: assessment(),
    questionnaire: questionnaire('personal'),
    result: evaluate(assessment()),
  });
  const pending = deferred();
  call.mockReturnValueOnce(pending.promise);
  const button = screen.getByRole('button', { name: 'Save full answers and plan' });
  act(() => {
    fireEvent.click(button);
    fireEvent.click(button);
  });
  expect(call.mock.calls.filter(([name]) => name === 'save_assessment')).toHaveLength(1);
  await act(async () => {
    pending.resolve(saved());
    await pending.promise;
  });
});
