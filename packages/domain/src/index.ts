import { personalizeQuestionnaire, personalizeResult } from './personalization';
export { contextSummary } from './personalization';
import { RUBRIC_VERSION } from '@ai-ireland/contracts';
import type {
  Action,
  Assessment,
  Choice,
  Dimension,
  Questionnaire,
  Result,
  RubricVersion,
  Track,
} from '@ai-ireland/contracts';

const dimensions: Dimension[] = ['use', 'prompting', 'checking', 'safety', 'access', 'improvement'];
const content: Record<
  Track,
  Record<Dimension, [string, string, string, string, string, string]>
> = {
  personal: {
    use: [
      'How often do you use generative AI?',
      'Think about tools such as ChatGPT or Copilot.',
      'I have not tried it',
      'I have tried a few things',
      'I use it regularly for useful tasks',
      'I use it thoughtfully across several tasks',
    ],
    prompting: [
      'How do you ask AI for help?',
      'A useful request includes a task, relevant context, and the kind of answer you need.',
      'I do not know where to start',
      'I ask a short question',
      'I include context and refine the answer',
      'I test and reuse approaches that work',
    ],
    checking: [
      'How do you check an AI answer?',
      'AI can sound confident while making mistakes.',
      'I usually accept the answer',
      'I read it for obvious mistakes',
      'I check important claims against reliable sources',
      'I use repeatable checks matched to the risk',
    ],
    safety: [
      'How do you decide what is safe to share?',
      'Use fictional or public examples when learning. Check your workplace rules.',
      'I have not thought about it',
      'I avoid obvious personal details',
      'I check permissions and tool settings before sharing',
      'I consistently apply clear data and review rules',
    ],
    access: [
      'Do you have a suitable tool and permission to use it?',
      'An approved tool and clear boundaries make practice easier.',
      'I do not have access yet',
      'I can try a tool but am unsure of the rules',
      'I have an appropriate tool and know the rules',
      'I choose suitable tools and help others use them safely',
    ],
    improvement: [
      'How do you know whether AI is helping?',
      'A small repeated task is enough to start learning.',
      'I have not chosen a task',
      'I have a task in mind',
      'I compare quality and effort on a regular task',
      'I review outcomes and improve my approach over time',
    ],
  },
  company: {
    use: [
      'How is generative AI used in your company?',
      'Answer from what you can observe. One perspective cannot represent everyone.',
      'We have not started',
      'A few people are experimenting',
      'Teams use it for repeatable tasks',
      'Useful adoption is supported across relevant teams',
    ],
    prompting: [
      'How do people learn to work with AI?',
      'Consider practical guidance, examples, and opportunities to practise.',
      'There is no guidance yet',
      'People mostly teach themselves',
      'We share useful examples and practical training',
      'Teams maintain and improve tested ways of working',
    ],
    checking: [
      'How are AI outputs reviewed?',
      'The level of review should reflect the consequences of a mistake.',
      'There is no shared approach',
      'Individuals check informally',
      'Important outputs have a clear review process',
      'Teams test quality and review failures systematically',
    ],
    safety: [
      'What guidance exists for safe AI use?',
      'Consider approved data, confidentiality, permissions, and human responsibility.',
      'There is no guidance yet',
      'People receive general cautions',
      'Clear rules describe approved tools and data',
      'Rules, ownership, and review processes are maintained',
    ],
    access: [
      'Can people access suitable, approved AI tools?',
      'Access includes practical support and understanding who can approve a tool.',
      'There is no agreed access',
      'Access is informal or uneven',
      'Relevant people have approved tools and support',
      'Access, support, and ownership are managed consistently',
    ],
    improvement: [
      'How does the company evaluate AI value?',
      'Start with a useful workflow and observable quality and effort.',
      'We have not chosen a use case',
      'We have ideas or small experiments',
      'We review results from selected workflows',
      'We regularly review outcomes and adjust adoption',
    ],
  },
};
export function questionnaire(
  track: Track,
  context?: Assessment['context'],
  rubricVersion: RubricVersion = RUBRIC_VERSION,
): Questionnaire {
  const base: Questionnaire = {
    track,
    rubricVersion,
    questions: dimensions.map((id) => {
      const [title, help, ...labels] = content[track][id];
      return {
        id,
        title,
        help,
        options: [
          ...labels.map((label, index) => ({ value: numericChoice(index), label })),
          { value: 'unknown', label: "I'm not sure" },
          { value: 'skip', label: 'Skip this question' },
        ],
      };
    }),
  };
  return context ? personalizeQuestionnaire(base, context) : base;
}
function numericChoice(index: number): Choice {
  const choices: Choice[] = ['0', '1', '2', '3'];
  return choices[index] ?? 'skip';
}
function score(choice: Choice | undefined): number | null {
  if (choice === undefined || choice === 'unknown' || choice === 'skip') return null;
  return Number(choice);
}
const actionLibrary: Record<Dimension, Omit<Action, 'dimension' | 'week'>> = {
  use: {
    title: 'Try one small task',
    task: 'Choose a low-risk task using public or fictional information. Try an approved AI tool and keep the useful parts.',
    example: 'Ask for a checklist for organising a fictional team meeting.',
    minutes: 15,
    doneWhen: 'You have completed one task and noted what helped.',
  },
  prompting: {
    title: 'Give the AI a clearer brief',
    task: 'Describe the task, relevant non-sensitive context, and your preferred format. Refine the first answer.',
    example:
      'Draft a friendly meeting agenda for five people. Return five bullet points and ask me what is missing.',
    minutes: 20,
    doneWhen: 'You have compared a short request with a more detailed brief.',
  },
  checking: {
    title: 'Practise checking an answer',
    task: 'Choose an AI response and verify its important claims using reliable original sources. Keep responsibility for the final decision.',
    example: 'Check dates and factual claims in a draft using the original published material.',
    minutes: 20,
    doneWhen: 'You have recorded what you checked and corrected any unsupported claims.',
  },
  safety: {
    title: 'Set simple sharing boundaries',
    task: 'Find your workplace guidance or write a short personal checklist. Identify what you may share and who to ask when uncertain.',
    example: 'Practise with a fictional customer instead of a real customer record.',
    minutes: 20,
    doneWhen: 'You can name an approved tool, safe inputs, and a person or source to consult.',
  },
  access: {
    title: 'Choose a suitable approved tool',
    task: 'Confirm which tool you can use and its data settings. Ask the responsible person if workplace permission is unclear.',
    example: 'Check whether your organisation provides an approved ChatGPT or Copilot account.',
    minutes: 15,
    doneWhen: 'You know which tool to use and its relevant boundaries.',
  },
  improvement: {
    title: 'Repeat and review a useful workflow',
    task: 'Repeat one task three times. Compare effort and quality with your usual approach, then decide what to keep.',
    example: 'Use a public document to create a draft summary, then check it against the original.',
    minutes: 30,
    doneWhen: 'You have three observations and a clear decision about the workflow.',
  },
};
const foundationLabels: Record<Dimension, string> = {
  use: 'Regular practical use',
  prompting: 'Clear briefs and iteration',
  checking: 'Checking important outputs',
  safety: 'Safe sharing boundaries',
  access: 'Access to suitable tools',
  improvement: 'Reviewing useful outcomes',
};
const developmentLibrary: Record<Dimension, Omit<Action, 'dimension' | 'week'>> = {
  use: {
    title: 'Improve a familiar workflow',
    task: 'Choose a task you already use AI for. Identify a remaining bottleneck and test one small change using approved inputs.',
    example:
      'Compare two approaches to summarising a public report while checking both against the original.',
    minutes: 25,
    doneWhen: 'You have compared the approaches and kept or rejected one change.',
  },
  prompting: {
    title: 'Make a useful brief reusable',
    task: 'Turn a successful brief into a short template with context, constraints and review criteria. Test it on two different public or fictional examples.',
    example: 'Create an agenda brief with placeholders for goal, audience and decisions.',
    minutes: 25,
    doneWhen: 'Your template works on two examples and includes a review checklist.',
  },
  checking: {
    title: 'Strengthen a quality check',
    task: 'Choose a known failure mode in an AI-assisted task. Add a repeatable check and try a deliberately flawed example.',
    example: 'Give a summary an incorrect date and confirm the source-checking process catches it.',
    minutes: 25,
    doneWhen: 'You have demonstrated that your check catches a realistic error.',
  },
  safety: {
    title: 'Review a sharing boundary',
    task: 'Check whether existing tool and data rules cover a new practical scenario. Clarify any uncertainty with the responsible person.',
    example: 'Confirm how a fictional customer example differs from an identifiable real record.',
    minutes: 20,
    doneWhen: 'The scenario has a clear approved approach and a named escalation route.',
  },
  access: {
    title: 'Make approved access easier',
    task: 'Document how to get suitable approved access and help one colleague understand the relevant boundaries.',
    example: 'Share a short guide to requesting an approved tool and checking its settings.',
    minutes: 20,
    doneWhen: 'Someone else can follow the guidance without sharing confidential information.',
  },
  improvement: {
    title: 'Review the value of a workflow',
    task: 'Review three recent examples. Compare effort, quality and remaining review work, then choose one improvement to test.',
    example:
      'Check whether AI drafting saves time once corrections and source checks are included.',
    minutes: 30,
    doneWhen: 'You have a documented keep, change or stop decision with supporting observations.',
  },
};
function stageFor(average: number, complete: boolean, safe: number | null): Result['stage'] {
  if (average < 0.75) return 'Starting';
  if (average < 1.5) return 'Exploring';
  if (average < 2.5 || !complete || safe === null || safe < 2) return 'Building';
  return 'Leading';
}
function checkingMeetsRubric(assessment: Assessment): boolean {
  const checking = score(assessment.answers.checking);
  return assessment.rubricVersion === '2026-10-v1' || (checking !== null && checking >= 2);
}
export function evaluate(assessment: Assessment): Result {
  const questions = questionnaire(
    assessment.track,
    assessment.context,
    assessment.rubricVersion,
  ).questions;
  const values = dimensions.map((dimension) => ({
    dimension,
    value: score(assessment.answers[dimension]),
  }));
  const known = values.filter(
    (entry): entry is { dimension: Dimension; value: number } => entry.value !== null,
  );
  const complete = known.length === dimensions.length;
  const average =
    known.reduce((total, entry) => total + entry.value, 0) / Math.max(known.length, 1);
  const stage =
    known.length < 3
      ? null
      : stageFor(
          average,
          complete && checkingMeetsRubric(assessment),
          score(assessment.answers.safety),
        );
  const priorities = [...values].sort((a, b) => (a.value ?? -1) - (b.value ?? -1));
  const actions = priorities.slice(0, 3).map(({ dimension, value }, index): Action => ({
    ...(value !== null && value >= 2 ? developmentLibrary[dimension] : actionLibrary[dimension]),
    dimension,
    week: index + 1,
  }));
  const evidence = questions.flatMap((question) => {
    const value = assessment.answers[question.id];
    const option = question.options.find((item) => item.value === value);
    return option ? [`${question.title} ${option.label}.`] : [];
  });
  const topics =
    assessment.rubricVersion === '2026-10-v1'
      ? priorities.slice(0, 3).map((entry) => actionLibrary[entry.dimension].title)
      : actions.map((action) => action.title);
  const painPoint = assessment.painPoint?.trim();
  const result: Result = {
    rubricVersion: assessment.rubricVersion,
    track: assessment.track,
    stage,
    provisional: !complete,
    answered: known.length,
    explanation:
      stage === null
        ? 'Answer at least three readiness questions for a directional stage. You can still start with these practical actions.'
        : `${stage} reflects the answers you shared. ${complete ? 'All six dimensions are represented.' : 'This is provisional because some dimensions are unanswered.'} This is guidance, not a certification.`,
    evidence,
    strengths: known
      .filter((entry) => entry.value >= 2)
      .map((entry) => foundationLabels[entry.dimension]),
    opportunities: topics,
    actions,
    exercise:
      typeof painPoint === 'string' && painPoint !== ''
        ? `For your goal “${painPoint}”, make a fictional or public example. Ask an approved AI tool for a first draft, improve the brief, then check the output before using it.`
        : 'Use a fictional meeting to practise: ask for an agenda, add context, then check whether every item serves the meeting goal.',
    learningTopics: topics,
    trainingFormats: [
      'Self-directed practice',
      'Peer review of a public example',
      'A short team practice session',
    ],
    respondentNote: assessment.track === 'company' ? 'Based on one person’s answers.' : null,
    confidenceBefore: assessment.confidenceBefore ?? null,
    confidenceAfter: assessment.confidenceAfter ?? null,
  };
  return assessment.context
    ? personalizeResult(
        result,
        typeof assessment.painPoint === 'string' && assessment.painPoint !== ''
          ? { ...assessment.context, goal: assessment.painPoint }
          : assessment.context,
      )
    : result;
}
