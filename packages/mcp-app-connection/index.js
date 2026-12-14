const transientCodes = new Set(['CONNECTION_CLOSED', 'REQUEST_TIMEOUT', -32000, -32001, -32603]);

// This only runs once the host has loaded the application document. It cannot
// repair a failed outer iframe navigation or operate the host's Retry button.
export function createAppConnection(app, { timeoutMs = 5000, retryDelays = [500, 1500] } = {}) {
  const lifetime = new AbortController();
  let pending;
  let closing;
  let disposed = false;
  const close = () => (closing ??= Promise.resolve().then(() => app.close()));
  async function initialize() {
    for (let attempt = 0; ; attempt++) {
      lifetime.signal.throwIfAborted();
      const request = new AbortController();
      const signal = AbortSignal.any([lifetime.signal, request.signal]);
      const timeout = Object.assign(
        new Error('The host connection timed out. Reopen the app to try again.'),
        { code: 'REQUEST_TIMEOUT' },
      );
      const timer = setTimeout(() => request.abort(timeout), timeoutMs);
      try {
        await abortable(() => app.connect(undefined, { timeout: timeoutMs, signal }), signal);
        lifetime.signal.throwIfAborted();
        return;
      } catch (error) {
        if (disposed) throw error;
        // Tear down the unsuccessful transport before the next handshake.
        await close();
        const delay = retryDelays[attempt];
        if (delay === undefined || !transientCodes.has(error?.code)) throw error;
        await pause(delay, lifetime.signal);
        closing = undefined;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return {
    ready() {
      if (disposed) return Promise.reject(new Error('The app connection is closed.'));
      // Calls made during startup all await the same handshake. A failed
      // connection stays failed until the component is explicitly reopened.
      return (pending ??= initialize());
    },
    async dispose() {
      if (disposed) return;
      disposed = true;
      lifetime.abort(new Error('The app connection is closed.'));
      await close();
    },
  };
}

async function abortable(operation, signal) {
  signal.throwIfAborted();
  let cancel;
  try {
    return await Promise.race([
      new Promise((_, reject) => {
        cancel = () => reject(signal.reason);
        signal.addEventListener('abort', cancel, { once: true });
      }),
      Promise.resolve().then(() => {
        signal.throwIfAborted();
        return operation();
      }),
    ]);
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}

function pause(ms, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, ms);
    signal.addEventListener('abort', cancel, { once: true });
  });
}
