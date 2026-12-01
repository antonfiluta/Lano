export function computeKanbanPosition(
  prev: number | null,
  next: number | null,
): number {
  if (prev !== null && next !== null) return (prev + next) / 2;
  if (prev !== null) return prev + 1;
  if (next !== null) return next - 1;
  return 1;
}
