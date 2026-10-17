import type { RefObject } from 'react';
import type { Track } from '@ai-ireland/contracts';
import { TrackArt } from './track-art';
import { StepHeading } from './step-heading';

const confidenceOptions = [
  { rating: 1, label: 'Very unsure', mouth: 'M10 22Q16 16 22 22' },
  { rating: 2, label: 'Unsure', mouth: 'M10 21Q16 18 22 21' },
  { rating: 3, label: 'Somewhat confident', mouth: 'M10 20H22' },
  { rating: 4, label: 'Confident', mouth: 'M10 19Q16 24 22 19' },
  { rating: 5, label: 'Very confident', mouth: 'M9 18Q16 28 23 18' },
];
export function ConfidenceStep({
  after,
  track,
  value,
  busy,
  heading,
  onChoose,
}: {
  after: boolean;
  track: Track;
  value: number | undefined;
  busy: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
  onChoose: (value: number | undefined) => void;
}): React.JSX.Element {
  return (
    <>
      <StepHeading
        heading={heading}
        title={after ? 'How confident do you feel now?' : 'How confident do you feel using AI?'}
        art={<TrackArt track={track} className="confidence-art" />}
      />
      {!after && <p className="muted confidence-cue">Choose a rating to continue.</p>}
      <div className="confidence-scale">
        {confidenceOptions.map(({ rating, label, mouth }) => (
          <div className="confidence-cell" key={rating}>
            <button
              disabled={busy}
              aria-label={`${String(rating)} of 5, ${label}`}
              aria-pressed={value === rating}
              className={
                value === rating ? 'confidence-tile selected' : 'confidence-tile secondary'
              }
              onClick={() => {
                onChoose(rating);
              }}
            >
              <svg
                className="confidence-face"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <circle cx="16" cy="16" r="13" />
                <circle cx="11.5" cy="12" r=".75" />
                <circle cx="20.5" cy="12" r=".75" />
                <path d={mouth} />
              </svg>
              <span>{rating}</span>
            </button>
            {(rating === 1 || rating === 5) && (
              <span className="confidence-caption muted">{label}</span>
            )}
          </div>
        ))}
      </div>
      <p className="optional-action">
        <button
          className="text-button"
          aria-label="Skip confidence question"
          disabled={busy}
          onClick={() => {
            onChoose(undefined);
          }}
        >
          Skip
        </button>
      </p>
    </>
  );
}
