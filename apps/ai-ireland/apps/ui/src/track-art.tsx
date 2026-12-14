import type { Track } from '@ai-ireland/contracts';
import personalArt from '@kimba-ai/brand-assets/illustrations/personal-readiness.webp';
import companyArt from '@kimba-ai/brand-assets/illustrations/company-readiness.webp';

export function TrackArt({
  track,
  className,
}: {
  track: Track;
  className: string;
}): React.JSX.Element {
  return (
    <img
      className={className}
      src={track === 'personal' ? personalArt : companyArt}
      width={768}
      height={512}
      alt=""
      draggable={false}
    />
  );
}
