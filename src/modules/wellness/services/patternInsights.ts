export interface Insight { message: string; confidence: number; }

export function detectTriggers(userId: string, timeframe: 'week' | 'month'): Insight[] {
  void userId;
  const c = timeframe === 'week' ? 78 : 85;
  return [
    { message: 'Most difficult moments occur late night on weekends.', confidence: c },
    { message: 'Resilience improves after movement sessions.', confidence: Math.min(99, c + 8) }
  ];
}
