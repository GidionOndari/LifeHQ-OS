export function projectSavings(monthlyReduction: number, targetAmount: number): { months: number; scenarios: string[] } {
  const months = Math.ceil(targetAmount / Math.max(1, monthlyReduction));
  return {
    months,
    scenarios: [
      `Reduce wants by 15% -> reach target in ${months} months`,
      `Remove one subscription -> reach target in ${Math.max(1, months - 2)} months`
    ]
  };
}
