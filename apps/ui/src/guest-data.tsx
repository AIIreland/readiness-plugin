import { useState } from 'react';
import type { Bridge } from './bridge';
import { background } from './background';
export function GuestData({
  bridge,
  onDeleted,
}: {
  bridge: Bridge;
  onDeleted: () => void;
}): React.JSX.Element | null {
  const [backup, setBackup] = useState('');
  const [key, setKey] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { guestData, deleteGuestData, guestKey, restoreGuestKey } = bridge;
  if (!guestData || !deleteGuestData || !guestKey || !restoreGuestKey) return null;
  function failed(): void {
    setMessage('This action did not finish. Check your recovery key and try again.');
  }
  async function run(action: () => Promise<void>): Promise<void> {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch {
      failed();
    } finally {
      setBusy(false);
    }
  }
  return (
    <details>
      <summary>Guest results & recovery</summary>
      <p>
        Guest results stay until you delete them. Back up your recovery key: it grants access to
        these results. Keep it private. A new chat or device may not retain it.
      </p>
      <button
        disabled={busy}
        onClick={() => {
          background(
            run(async () => {
              const data = await guestData();
              setBackup(JSON.stringify({ recoveryKey: guestKey(), ...data }, null, 2));
            }),
            failed,
          );
        }}
      >
        Export guest results and recovery key
      </button>
      {backup !== '' && (
        <label>
          Guest results backup
          <textarea readOnly rows={8} value={backup} />
        </label>
      )}
      <label>
        Recovery key
        <input
          type="password"
          autoComplete="off"
          value={key}
          onChange={(event) => {
            setKey(event.target.value);
          }}
        />
      </label>
      <button
        disabled={busy}
        onClick={() => {
          try {
            restoreGuestKey(key);
            setBackup('');
            setKey('');
            setMessage('Recovery key restored. Export to view your guest results.');
          } catch {
            setMessage('Enter a valid recovery key.');
          }
        }}
      >
        Use recovery key
      </button>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (confirmation !== 'delete') return;
          background(
            run(async () => {
              await deleteGuestData();
              onDeleted();
              setBackup('');
              setConfirmation('');
              setMessage('Guest results deleted. Linked account results are unchanged.');
            }),
            failed,
          );
        }}
      >
        <label>
          Type delete to delete guest results
          <input
            value={confirmation}
            disabled={busy}
            autoComplete="off"
            onChange={(event) => {
              setConfirmation(event.target.value);
            }}
          />
        </label>
        <button disabled={busy || confirmation !== 'delete'}>
          Delete guest results permanently
        </button>
      </form>
      {message !== '' && <p role="status">{message}</p>}
    </details>
  );
}
