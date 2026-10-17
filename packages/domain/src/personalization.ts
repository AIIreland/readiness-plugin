import type {
  Dimension,
  Personalization,
  Questionnaire,
  Result,
  Track,
  Workflow,
} from '@ai-ireland/contracts';

const workflows: Record<Workflow, { task: string; output: string; example: string }> = {
  writing: {
    task: 'drafting and editing',
    output: 'drafts',
    example: 'draft a short update for a fictional project',
  },
  research: {
    task: 'researching a topic',
    output: 'research summaries',
    example: 'summarise a public article and list the claims to check',
  },
  analysis: {
    task: 'analysing information',
    output: 'analyses',
    example: 'compare patterns in a small fictional dataset',
  },
  coding: {
    task: 'writing and reviewing code',
    output: 'code suggestions',
    example: 'write a small function with fictional inputs and test its edge cases',
  },
  customer_support: {
    task: 'supporting customers',
    output: 'customer replies',
    example: 'draft a reply to a fictional customer using a public FAQ',
  },
  operations: {
    task: 'planning everyday work',
    output: 'plans and checklists',
    example: 'create a checklist for a fictional team handover',
  },
  general: {
    task: 'a useful everyday task',
    output: 'AI outputs',
    example: 'create an agenda for a fictional team meeting',
  },
};
export function contextSummary(context: Personalization): string {
  return [
    context.role,
    context.industry,
    context.companySize !== undefined && `Team size: ${context.companySize}`,
    context.tools?.join(', '),
    typeof context.goal === 'string' && context.goal !== '' && `Goal: ${context.goal}`,
    context.workflow !== undefined && `Focus: ${workflows[context.workflow].task}`,
    context.explanationStyle !== undefined && `Explanation: ${context.explanationStyle}`,
  ]
    .filter(Boolean)
    .join(' · ');
}
function language(context: Personalization): string {
  switch (context.explanationStyle) {
    case 'simple':
      return 'Start with one small example. There are no trick questions.';
    case 'technical':
      return 'Consider inputs, constraints, failure cases and human review.';
    case 'practical':
      return 'Think about a recent task and what you actually did.';
    case undefined:
      return '';
  }
}
function details(context: Personalization) {
  const work = workflows[context.workflow ?? 'general'];
  const tool = context.tools?.join(' or ') ?? 'an approved AI tool';
  const setting = [
    typeof context.role === 'string' && context.role !== '' && `your ${context.role} role`,
    typeof context.industry === 'string' &&
      context.industry !== '' &&
      `the ${context.industry} sector`,
  ]
    .filter(Boolean)
    .join(' in ');
  const task =
    typeof context.goal === 'string' && context.goal !== ''
      ? `your goal “${context.goal}”`
      : work.task;
  return { work, tool, setting, task };
}
export function personalizeQuestionnaire(
  base: Questionnaire,
  context: Personalization,
): Questionnaire {
  const { work, tool, setting, task } = details(context);
  const titles: Record<Track, Record<Dimension, string>> = {
    personal: {
      use: `How often do you use AI for ${work.task}?`,
      prompting: `How do you brief AI when working on ${work.task}?`,
      checking: `How do you check AI-generated ${work.output}?`,
      safety: `How do you decide what is safe to share for ${work.task}?`,
      access: `Do you have suitable tools and permission for ${work.task}?`,
      improvement: `How do you judge whether AI helps with ${work.task}?`,
    },
    company: {
      use: `How does your company use AI for ${work.task}?`,
      prompting: `How do people learn to brief AI for ${work.task}?`,
      checking: `How are AI-generated ${work.output} reviewed in your company?`,
      safety: `What safe-use guidance covers ${work.task}?`,
      access: `Can the relevant people access approved AI tools for ${work.task}?`,
      improvement: `How does your company evaluate AI's value for ${work.task}?`,
    },
  };
  const examples: Record<Dimension, string> = {
    use: `Using ${tool}, ${work.example}.`,
    prompting: `Give ${tool} a clear task, audience, constraints and output format to ${work.example}.`,
    checking: `When you ${work.example}, compare the important details with the original source and check for omissions.`,
    safety: `Use fictional or public inputs when you ${work.example}. Check your actual workplace rules before sharing real information.`,
    access: `For ${task}, confirm approved access and data settings for ${tool}; a remembered tool name does not establish permission.`,
    improvement: `For ${task}, compare time, quality and review effort across three attempts.`,
  };
  const followUps: Record<Dimension, string> = {
    use: 'What is one recent example, and how often do you repeat it?',
    prompting: 'What context do you include, and how do you improve the first response?',
    checking: `Which mistake in ${work.output} would matter most, and how would you catch it?`,
    safety: 'What information would you leave out, and who can clarify the sharing rules?',
    access: `Who approves ${tool} for this task, and which settings or limits apply?`,
    improvement: 'What would convince you that the result was useful enough to keep?',
  };
  return {
    ...base,
    questions: base.questions.map((question) => ({
      ...question,
      title: titles[base.track][question.id],
      help: [
        question.help,
        setting !== '' && `Think about ${setting}.`,
        context.companySize !== undefined && `Team size you confirmed: ${context.companySize}.`,
        language(context),
      ]
        .filter(Boolean)
        .join(' '),
      example: examples[question.id],
      followUp: followUps[question.id],
    })),
  };
}
export function personalizeResult(base: Result, context: Personalization): Result {
  const { work, tool, task } = details(context);
  const examples: Record<Dimension, string> = {
    use: `Use ${tool} to ${work.example}, then compare it with your usual approach.`,
    prompting: `Ask ${tool} to ${work.example}. Include audience, constraints, output format and review criteria; refine the draft.`,
    checking: `Use a public or fictional example of ${work.output}; verify important details and deliberately test a plausible error.`,
    safety: `For ${task}, write a safe-input checklist using fictional information and confirm it against actual workplace rules.`,
    access: `Confirm whether ${tool} is approved for ${task}, including its data settings and the responsible contact.`,
    improvement: `Repeat a public or fictional example for ${task} three times; compare total effort, quality and corrections.`,
  };
  return {
    ...base,
    actions: base.actions.map((action) => ({ ...action, example: examples[action.dimension] })),
    exercise: `For ${task}, use ${tool} to ${work.example}. Start with public or fictional inputs, refine the brief and check the output. Decide what helped and what you would change.`,
  };
}
