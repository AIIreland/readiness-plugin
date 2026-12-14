import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAppConnection } from '../index.js';

test('concurrent callers share initialization and tools are not part of recovery', async () => {
  let accept;
  let calls = 0;
  const app = {
    connect: () => {
      calls++;
      return new Promise((resolve) => {
        accept = resolve;
      });
    },
    close: async () => {},
  };
  const connection = createAppConnection(app);
  const first = connection.ready(),
    second = connection.ready();
  assert.equal(first, second);
  await Promise.resolve();
  accept();
  await Promise.all([first, second, connection.ready()]);
  assert.equal(calls, 1);
  await connection.dispose();
});

for (const code of ['REQUEST_TIMEOUT', 'CONNECTION_CLOSED', -32000, -32001, -32603]) {
  test(`closes failed transports and recovers transient code ${code}`, async () => {
    const events = [];
    const connection = createAppConnection(
      {
        connect: async () => {
          events.push('connect');
          if (events.length === 1) throw { code };
        },
        close: async () => {
          events.push('close');
        },
      },
      { retryDelays: [1] },
    );
    await connection.ready();
    assert.deepEqual(events, ['connect', 'close', 'connect']);
    await connection.dispose();
    assert.equal(events.at(-1), 'close');
  });
}

test('unanswered handshakes time out, abort and terminate without hanging', async () => {
  const signals = [];
  let closes = 0;
  const connection = createAppConnection(
    {
      connect: (_, { signal }) => {
        signals.push(signal);
        return new Promise(() => {});
      },
      close: async () => {
        closes++;
      },
    },
    { timeoutMs: 5, retryDelays: [1, 1] },
  );
  await assert.rejects(connection.ready(), { code: 'REQUEST_TIMEOUT' });
  await assert.rejects(connection.ready(), { code: 'REQUEST_TIMEOUT' });
  assert.equal(signals.length, 3);
  assert.equal(closes, 3);
  assert(signals.every((signal) => signal.aborted));
  await connection.dispose();
  assert.equal(closes, 3);
});

for (const error of [
  new Error('permission denied'),
  { code: -32602 },
  { code: 401 },
  { code: 429 },
  null,
]) {
  test(`permanent or unknown error is not retried: ${JSON.stringify(error)}`, async () => {
    let calls = 0;
    const connection = createAppConnection({
      connect: async () => {
        calls++;
        throw error;
      },
      close: async () => {},
    });
    await connection.ready().then(
      () => assert.fail('must reject'),
      (actual) => assert.equal(actual, error),
    );
    assert.equal(calls, 1);
  });
}

test('disposal cancels a pending handshake and blocks later calls', async () => {
  let calls = 0,
    closes = 0;
  const connection = createAppConnection({
    connect: () => {
      calls++;
      return new Promise(() => {});
    },
    close: async () => {
      closes++;
    },
  });
  const result = assert.rejects(connection.ready(), /closed/);
  await Promise.resolve();
  await connection.dispose();
  await connection.dispose();
  await result;
  await assert.rejects(connection.ready(), /closed/);
  assert.equal(calls, 1);
  assert.equal(closes, 1);
});

test('disposal during backoff prevents another transport', async () => {
  let calls = 0;
  let closed;
  const didClose = new Promise((resolve) => {
    closed = resolve;
  });
  const connection = createAppConnection(
    {
      connect: async () => {
        calls++;
        throw { code: -32001 };
      },
      close: async () => {
        closed();
      },
    },
    { retryDelays: [1000] },
  );
  const result = assert.rejects(connection.ready(), /closed/);
  await didClose;
  await connection.dispose();
  await result;
  assert.equal(calls, 1);
});

test('immediate disposal prevents a queued connection from starting', async () => {
  let calls = 0;
  const connection = createAppConnection({
    connect: async () => {
      calls++;
    },
    close: async () => {},
  });
  const result = assert.rejects(connection.ready(), /closed/);
  await connection.dispose();
  await result;
  assert.equal(calls, 0);
});
