import { describe, expect, it } from 'vitest';
import { personalizationSchema, workflowSchema } from '@ai-ireland/contracts';
import type { Dimension, Personalization } from '@ai-ireland/contracts';
import { contextSummary, evaluate, questionnaire } from '@ai-ireland/domain';
import { assessment } from '../fixtures';

const professionalContext: Personalization = {
  confirmed: true,
  role: 'Operations lead',
  industry: 'Retail',
  companySize: '11–50',
  tools: ['ChatGPT', 'Copilot'],
  goal: 'Improve weekly reporting',
  workflow: 'analysis',
  explanationStyle: 'practical',
};
describe('confirmed professional personalisation', () => {
  it('requires a useful confirmed summary and rejects unrelated profiles and restricted inputs', () => {
    expect(personalizationSchema.parse(professionalContext)).toEqual(professionalContext);
    for (const context of [
      {},
      { confirmed: true },
      { ...professionalContext, confirmed: false },
      { ...professionalContext, memories: ['private history'] },
      { ...professionalContext, name: 'Private' },
      { ...professionalContext, dateOfBirth: '1990-01-01' },
      { ...professionalContext, gender: 'unspecified' },
      { ...professionalContext, role: 'person@example.test' },
      { ...professionalContext, goal: 'phone 0871234567' },
      { ...professionalContext, goal: 'password: private' },
      { ...professionalContext, tools: [] },
      { ...professionalContext, goal: 'x'.repeat(161) },
      { ...professionalContext, role: '   ' },
    ])
      expect(personalizationSchema.safeParse(context).success).toBe(false);
  });
  it.each(workflowSchema.options)(
    'tailors %s examples in both tracks without changing answer anchors',
    (workflow) => {
      for (const track of ['personal', 'company'] as const) {
        for (const explanationStyle of ['simple', 'practical', 'technical'] as const) {
          const context = { ...professionalContext, workflow, explanationStyle };
          const original = questionnaire(track);
          const tailored = questionnaire(track, context);
          expect(tailored.questions).toHaveLength(6);
          expect(tailored.rubricVersion).toBe(original.rubricVersion);
          expect(tailored.questions.map(({ id, options }) => ({ id, options }))).toEqual(
            original.questions.map(({ id, options }) => ({ id, options })),
          );
          expect(
            tailored.questions.every((question) => question.example && question.followUp),
          ).toBe(true);
          expect(tailored.questions[0]?.help).toContain('Operations lead');
          expect(tailored.questions[0]?.help).toContain('Retail');
          expect(tailored.questions[0]?.help).toContain('11–50');
          expect(
            tailored.questions.find((question) => question.id === 'access')?.example,
          ).toContain('ChatGPT or Copilot');
        }
      }
    },
  );
  it('supports sparse context and reports only the fields supplied', () => {
    const context: Personalization = { confirmed: true, role: 'Developer' };
    expect(contextSummary(context)).toBe('Developer');
    expect(questionnaire('personal', context).questions[0]?.help).toContain('Developer');
    const toolOnly: Personalization = { confirmed: true, tools: ['ChatGPT'] };
    expect(contextSummary(toolOnly)).toBe('ChatGPT');
    expect(questionnaire('company', toolOnly).questions[0]?.help).toBe(
      questionnaire('company').questions[0]?.help,
    );
    expect(contextSummary(professionalContext)).toContain('Goal: Improve weekly reporting');
    expect(contextSummary(professionalContext)).toContain('Focus: analysing information');
  });
  it('keeps readiness and recommended action priorities identical for the same explicit answers', () => {
    const cases = [
      assessment({ answers: {} }),
      assessment({ answers: { use: 'unknown', safety: 'skip' } }),
      ...(['0', '1', '2', '3'] as const).map((choice) =>
        assessment({
          answers: {
            use: choice,
            prompting: choice,
            checking: choice,
            safety: choice,
            access: choice,
            improvement: choice,
          },
        }),
      ),
    ];
    for (const input of cases) {
      const base = evaluate(input);
      const tailored = evaluate({ ...input, context: professionalContext });
      expect({
        stage: tailored.stage,
        answered: tailored.answered,
        provisional: tailored.provisional,
        strengths: tailored.strengths,
        opportunities: tailored.opportunities,
      }).toEqual({
        stage: base.stage,
        answered: base.answered,
        provisional: base.provisional,
        strengths: base.strengths,
        opportunities: base.opportunities,
      });
      expect(tailored.actions.map((action) => ({ ...action, example: '' }))).toEqual(
        base.actions.map((action) => ({ ...action, example: '' })),
      );
      expect(tailored.exercise).toContain('Improve weekly reporting');
    }
  });
  it('tailors each action and lets a newly supplied task override the earlier context goal', () => {
    const dimensions: Dimension[] = [
      'use',
      'prompting',
      'checking',
      'safety',
      'access',
      'improvement',
    ];
    for (const dimension of dimensions) {
      const input = assessment();
      input.answers[dimension] = '0';
      const result = evaluate({ ...input, context: professionalContext });
      expect(result.actions[0]?.dimension).toBe(dimension);
      expect(result.actions[0]?.example).not.toBe(evaluate(input).actions[0]?.example);
    }
    expect(
      evaluate({ ...assessment(), context: { confirmed: true, industry: 'Education' } }).exercise,
    ).toContain('an approved AI tool');
    expect(
      evaluate({
        ...assessment(),
        context: professionalContext,
        painPoint: 'Plan a fictional workshop',
      }).exercise,
    ).toContain('Plan a fictional workshop');
  });
});
