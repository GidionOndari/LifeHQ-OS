export function calculateDerivedProgress(goalId: string): number {
  if (goalId.includes('weight')) return Math.min(100, (18 / 30) * 60 + (22 / 30) * 40);
  if (goalId.includes('savings')) return Math.min(100, (4500 / 10000) * 100);
  return Math.min(100, (8 / 12) * 100);
}
