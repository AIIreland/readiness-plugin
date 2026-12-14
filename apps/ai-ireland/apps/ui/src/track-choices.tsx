import { Button } from '@kimba-ai/ui';
import type { Preferences, Track } from '@ai-ireland/contracts';
import { PendingLabel } from './feedback';
import { TrackArt } from './track-art';

const tracks: { track: Track; title: string }[] = [
  { track: 'personal', title: 'Assess myself' },
  { track: 'company', title: 'Assess my company' },
];

export function TrackChoices({
  busy,
  onChoose,
  preferred = 'ask',
  opening,
}: {
  busy: boolean;
  preferred?: Preferences['preferredTrack'];
  opening?: Track | undefined;
  onChoose: (track: Track) => void;
}): React.JSX.Element {
  return (
    <div className="track-grid">
      {[...tracks]
        .sort((a, b) => Number(b.track === preferred) - Number(a.track === preferred))
        .map(({ track, title }) => (
          <Button
            variant="secondary"
            key={track}
            className={track === preferred ? 'track-card preferred' : 'track-card'}
            disabled={busy}
            onClick={() => {
              onChoose(track);
            }}
          >
            <TrackArt track={track} className="track-card-art" />
            <span className="track-card-heading">
              <span className="track-card-title">
                <PendingLabel busy={opening === track} label={title} pending="Opening…" />
                {track === preferred && <span className="preferred-label muted">Preferred</span>}
              </span>
              <span className="track-card-arrow" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none" focusable="false">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              </span>
            </span>
          </Button>
        ))}
    </div>
  );
}
