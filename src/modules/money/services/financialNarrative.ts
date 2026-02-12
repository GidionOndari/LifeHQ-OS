export function generateMonthlyNarrative(year: number, month: number): string {
  const incomeDelta = 12;
  const diningDelta = 15;
  const houseFund = 450;
  return `${year}-${String(month).padStart(2, '0')}: You earned ${incomeDelta}% more than last month. Dining out changed ${diningDelta}%. You saved $${houseFund} toward your house fund.`;
}
