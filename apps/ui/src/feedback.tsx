export type ActionName =
  | 'connection'
  | 'start'
  | 'context'
  | 'finish'
  | 'save'
  | 'history'
  | 'record'
  | 'privacy'
  | 'download'
  | 'delete'
  | 'connect';

export interface FeedbackState {
  action: ActionName;
  message: string;
  kind: 'error' | 'notice';
}

export function Feedback({
  action,
  state,
}: {
  action: ActionName;
  state: FeedbackState | null;
}): React.JSX.Element | null {
  if (state?.action !== action) return null;
  return (
    <p role={state.kind === 'error' ? 'alert' : 'status'} className={state.kind}>
      {state.message}
    </p>
  );
}

export function PendingLabel({
  busy,
  label,
  pending,
}: {
  busy: boolean;
  label: string;
  pending: string;
}): React.JSX.Element {
  return (
    <span className="pending-label">
      <span className={busy ? 'pending-original' : undefined} aria-hidden={busy || undefined}>
        {label}
      </span>
      <span
        className={busy ? 'pending-message' : 'pending-message pending-hidden'}
        role={busy ? 'status' : undefined}
        aria-hidden={!busy || undefined}
      >
        {pending}
      </span>
    </span>
  );
}
