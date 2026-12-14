// OAuth's exported RPC entrypoint is not exercised in the Node test runner.
export class WorkerEntrypoint {
  readonly runtime = 'test';
}
