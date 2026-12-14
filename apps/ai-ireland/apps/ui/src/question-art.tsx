import type { Dimension } from '@ai-ireland/contracts';
import useArt from '@kimba-ai/brand-assets/illustrations/question-use.webp';
import promptingArt from '@kimba-ai/brand-assets/illustrations/question-prompting.webp';
import checkingArt from '@kimba-ai/brand-assets/illustrations/question-checking.webp';
import safetyArt from '@kimba-ai/brand-assets/illustrations/question-safety.webp';
import accessArt from '@kimba-ai/brand-assets/illustrations/question-access.webp';
import improvementArt from '@kimba-ai/brand-assets/illustrations/question-improvement.webp';

const artwork: Record<Dimension, string> = {
  use: useArt,
  prompting: promptingArt,
  checking: checkingArt,
  safety: safetyArt,
  access: accessArt,
  improvement: improvementArt,
};
export const questionLabels: Record<Dimension, string> = {
  use: 'Everyday AI',
  prompting: 'Clearer prompts',
  checking: 'Checking answers',
  safety: 'Safe sharing',
  access: 'The right tools',
  improvement: 'Making progress',
};
export function QuestionArt({ dimension }: { dimension: Dimension }): React.JSX.Element {
  return <img src={artwork[dimension]} width={640} height={427} alt="" draggable={false} />;
}
