import { UiIcon } from './icons';
import { useId } from 'react';
import type { Action } from '@ai-ireland/contracts';

export function Plan({
  actions,
  compact = false,
}: {
  actions: Action[];
  compact?: boolean;
}): React.JSX.Element {
  const name = useId();
  return (
    <ol className={compact ? 'plan plan-compact' : 'plan'}>
      {actions.map((action, index) => (
        <li key={action.dimension}>
          {compact ? (
            <>
              <span className="plan-number" aria-hidden="true">
                {action.week}
              </span>
              <h3>{action.title}</h3>
            </>
          ) : (
            <details className="plan-action" name={name} open={index === 0}>
              <summary>
                <span className="plan-meta muted">
                  Week {action.week} · {action.minutes} minutes
                </span>
                <span className="plan-title">{action.title}</span>
                <UiIcon name="chevron" />
              </summary>
              <p>{action.task}</p>
              <p>
                <strong>Example:</strong> {action.example}
              </p>
              <p>
                <strong>Done when:</strong> {action.doneWhen}
              </p>
            </details>
          )}
        </li>
      ))}
    </ol>
  );
}
