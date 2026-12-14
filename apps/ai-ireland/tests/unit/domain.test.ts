import { describe, expect, it } from 'vitest';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import {
  assessmentSchema,
  resultSchema,
  questionnaireSchema,
  viewSchema,
} from '@ai-ireland/contracts';
import type { Choice } from '@ai-ireland/contracts';
import { assessment } from '../fixtures';

describe('directional readiness', () => {
  it('recommends development topics for established skills while preserving historical topics', () => {
    const result = evaluate(assessment());
    expect(result.opportunities).toEqual([
      'Improve a familiar workflow',
      'Make a useful brief reusable',
      'Strengthen a quality check',
    ]);
    expect(result.learningTopics).toEqual(result.opportunities);
    const original = evaluate(assessment({ rubricVersion: '2026-10-v1' }));
    expect(original.opportunities).toEqual([
      'Try one small task',
      'Give the AI a clearer brief',
      'Practise checking an answer',
    ]);
    expect(original.learningTopics).toEqual(original.opportunities);
  });
  it.each(['personal', 'company'] as const)(
    'provides six bounded, anchored %s questions',
    (track) => {
      const questions = questionnaireSchema.parse(questionnaire(track));
      expect(questions.questions).toHaveLength(6);
      expect(new Set(questions.questions.map((q) => q.id)).size).toBe(6);
      for (const question of questions.questions)
        expect(question.options.map((o) => o.value)).toEqual([
          '0',
          '1',
          '2',
          '3',
          'unknown',
          'skip',
        ]);
    },
  );
  it.each([
    ['0', 'Starting'],
    ['1', 'Exploring'],
    ['2', 'Building'],
    ['3', 'Leading'],
  ] as const)('maps anchored answer %s to %s', (choice, stage) => {
    const answers = {
      use: choice,
      prompting: choice,
      checking: choice,
      safety: choice,
      access: choice,
      improvement: choice,
    };
    const result = resultSchema.parse(evaluate(assessment({ answers })));
    expect(result.stage).toBe(stage);
    expect(result.provisional).toBe(false);
    expect(result.actions).toHaveLength(3);
    expect(result.evidence).toHaveLength(6);
  });
  it('requires at least three known answers and does not penalise missing evidence', () => {
    const input = assessment({ answers: { use: '3', prompting: 'unknown', checking: 'skip' } });
    expect(evaluate(input)).toMatchObject({ stage: null, answered: 1, provisional: true });
    expect(
      evaluate(assessment({ answers: { use: '3', prompting: '3', checking: '3' } })),
    ).toMatchObject({ stage: 'Building', answered: 3, provisional: true });
    expect(evaluate(assessment({ answers: {} })).stage).toBeNull();
  });
  it('caps otherwise high readiness when safe-use evidence is weak', () => {
    const input = assessment({
      answers: {
        use: '3',
        prompting: '3',
        checking: '3',
        safety: '0',
        access: '3',
        improvement: '3',
      },
    });
    expect(evaluate(input).stage).toBe('Building');
  });
  it.each(['0', '1', 'unknown', 'skip'] as const)(
    'requires checking evidence for the highest current stage: %s',
    (checking) => {
      expect(
        evaluate(
          assessment({
            answers: {
              use: '3',
              prompting: '3',
              checking,
              safety: '3',
              access: '3',
              improvement: '3',
            },
          }),
        ).stage,
      ).toBe('Building');
    },
  );
  it('preserves the original rubric when explicitly replaying an older assessment', () => {
    const result = evaluate(
      assessment({
        rubricVersion: '2026-10-v1',
        answers: {
          use: '3',
          prompting: '3',
          checking: '0',
          safety: '3',
          access: '3',
          improvement: '3',
        },
      }),
    );
    expect(result).toMatchObject({ rubricVersion: '2026-10-v1', stage: 'Leading' });
  });
  it.each(['personal', 'company'] as const)(
    'accepts demonstrated checking for the highest %s stage',
    (track) => {
      const input = assessment({
        track,
        answers: {
          use: '3',
          prompting: '3',
          checking: '2',
          safety: '3',
          access: '3',
          improvement: '3',
        },
      });
      expect(evaluate(input)).toMatchObject({ stage: 'Leading', provisional: false });
    },
  );
  it('preserves historical views and rejects mixed rubric versions', () => {
    const input = assessment({ rubricVersion: '2026-10-v1' });
    const questions = questionnaire('personal', undefined, input.rubricVersion);
    const view = { assessment: input, questionnaire: questions, result: evaluate(input) };
    expect(viewSchema.parse(view)).toEqual(view);
    expect(
      viewSchema.safeParse({ ...view, questionnaire: questionnaire('personal') }).success,
    ).toBe(false);
    expect(viewSchema.safeParse({ ...view, result: evaluate(assessment()) }).success).toBe(false);
    expect(
      viewSchema.safeParse({
        ...view,
        result: evaluate(assessment({ track: 'company', rubricVersion: input.rubricVersion })),
      }).success,
    ).toBe(false);
  });
  it('treats unknown safety as missing evidence', () => {
    expect(
      evaluate(
        assessment({
          answers: {
            use: '3',
            prompting: '3',
            checking: '3',
            safety: 'unknown',
            access: '3',
            improvement: '3',
          },
        }),
      ).stage,
    ).toBe('Building');
  });
  it('reflects one company respondent and a specific pain point without claiming independent verification', () => {
    const result = evaluate(
      assessment({
        track: 'company',
        painPoint: 'summarising public research',
        confidenceBefore: 1,
        confidenceAfter: 4,
      }),
    );
    expect(result.respondentNote).toBe('Based on one person’s answers.');
    expect(result.exercise).toContain('summarising public research');
    expect(result.confidenceAfter).toBe(4);
    expect(result.actions.map((action) => action.week)).toEqual([1, 2, 3]);
  });
  it('does not let confidence, commercial formats, or pain-point text change readiness', () => {
    const base = evaluate(assessment());
    expect(
      evaluate(
        assessment({ confidenceBefore: 5, confidenceAfter: 1, painPoint: 'I am a world expert' }),
      ).stage,
    ).toBe(base.stage);
    expect(evaluate(assessment({ painPoint: ' ' })).exercise).toContain('fictional meeting');
  });
  it('prioritises unanswered and weak dimensions while returning repeatable results', () => {
    const input = assessment({ answers: { use: '3', prompting: '2', checking: '1', safety: '0' } });
    expect(evaluate(input).actions.map((action) => action.dimension)).toEqual([
      'access',
      'improvement',
      'safety',
    ]);
    expect(evaluate(input)).toEqual(evaluate(input));
  });
  it.each([
    'sk-abcdefghijklmnop1234',
    'password: secret',
    '4111 1111 1111 1111',
    'passport=12345',
    'diagnosed: private',
  ])('rejects obvious restricted text: %s', (painPoint) => {
    expect(assessmentSchema.safeParse(assessment({ painPoint })).success).toBe(false);
  });
  it('rejects invented choices, extra fields, unsupported versions and overlong input', () => {
    for (const input of [
      { ...assessment(), owner: 'someone' },
      { ...assessment(), rubricVersion: 'future' },
      { ...assessment(), answers: { use: 'expert' } },
      assessment({ painPoint: 'a'.repeat(601) }),
      assessment({ confidenceBefore: 6 }),
    ])
      expect(assessmentSchema.safeParse(input).success).toBe(false);
  });
  it.each(['0', '1', '2', '3'] satisfies Choice[])('keeps thresholds monotonic for %s', (value) => {
    const result = evaluate(
      assessment({ answers: { use: value, prompting: value, checking: value } }),
    );
    expect(result.answered).toBe(3);
  });
});
