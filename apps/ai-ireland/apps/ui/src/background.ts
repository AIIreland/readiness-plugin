/** Run optional or already-handled work with an explicit rejection policy. */
export function background(
  work: Promise<unknown> | undefined,
  onError: (error: unknown) => void,
): void {
  work?.catch(onError);
}
