export interface AppConnectionTarget {
  connect(transport: undefined, options: { timeout: number; signal: AbortSignal }): Promise<void>;
  close(): Promise<void>;
}
export interface AppConnection {
  ready(): Promise<void>;
  dispose(): Promise<void>;
}
/** Retries initialization only. Never wraps or repeats tools, writes or messages. */
export function createAppConnection(
  app: AppConnectionTarget,
  options?: { timeoutMs?: number; retryDelays?: readonly number[] },
): AppConnection;
