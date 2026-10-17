import { useId } from 'react';
import type { ReactNode } from 'react';
import type { Action, Result } from '@ai-ireland/contracts';
import { Plan } from './plan';

const interpretations = {
  Starting: 'Start with one useful task. You can build confidence as you go.',
  Exploring: 'You’re finding what AI can do. A few repeatable habits will help you move forward.',
  Building: 'You have useful foundations. Your next step is to make good practices repeatable.',
  Leading:
    'Your answers show established practices. Keep checking outcomes and refining what works.',
};

export function StageMeaning({ stage }: { stage: Result['stage'] }): React.JSX.Element {
  return (
    <p>
      {stage !== null ? interpretations[stage] : 'Choose a small task to find your starting point.'}
    </p>
  );
}

export function PlanPanel({
  actions,
  compact,
  embedded,
  busy,
  onToggle,
  children,
}: {
  actions: Action[];
  compact: boolean;
  embedded: boolean;
  busy: boolean;
  onToggle: () => void;
  children: ReactNode;
}): React.JSX.Element {
  const id = useId();
  return (
    <>
      <div className="plan-heading">
        <h2>Your next 30 days</h2>
        {embedded && (
          <button
            className={compact ? 'finish-button' : 'text-button'}
            disabled={busy}
            onClick={onToggle}
            aria-expanded={!compact}
            aria-controls={id}
          >
            {compact ? 'View complete plan' : 'Show less'}
          </button>
        )}
      </div>
      <div id={id} className="plan-content">
        <Plan actions={actions} compact={compact} />
        {!compact && children}
      </div>
    </>
  );
}
