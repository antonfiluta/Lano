// The same formula as lano-api. It is used ONLY to show the result at once (optimistic UI).
// The server decides the real position.
export function computePosition(
  prev: number | null,
  next: number | null,
): number {
  if (prev !== null && next !== null) return (prev + next) / 2;
  if (prev !== null) return prev + 1; // last
  if (next !== null) return next - 1; // first (works for negative numbers too)
  return 1; // empty
}
