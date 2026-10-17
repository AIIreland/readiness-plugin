import type { ReactNode, RefObject } from 'react';

export function StepHeading({
  title,
  art,
  heading,
}: {
  title: string;
  art: ReactNode;
  heading: RefObject<HTMLHeadingElement | null>;
}): React.JSX.Element {
  return (
    <div className="step-hero">
      <div className="step-title">
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
      </div>
      <div className="step-art">{art}</div>
    </div>
  );
}
