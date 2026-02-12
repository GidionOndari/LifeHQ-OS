import { describe, expect, it } from 'vitest';
import { StreakService } from '../../src/core/services/StreakService';

describe('streak edge cases', () => {
  const service = new StreakService();

  it('handles 3am cutoff boundary', () => {
    const result = service.calculateStreak('a', [{ date: '2026-03-01', completed: true }, { date: '2026-03-02', completed: true }], 'America/New_York', 3);
    expect(result.bestStreak).toBeGreaterThanOrEqual(2);
  });

  it('handles leap day and year boundary', () => {
    const result = service.calculateStreak('a', [
      { date: '2024-12-31', completed: true },
      { date: '2025-01-01', completed: true },
      { date: '2025-02-28', completed: true },
      { date: '2025-03-01', completed: true }
    ]);
    expect(result.bestStreak).toBeGreaterThan(1);
  });

  it('handles DST boundaries without throwing', () => {
    expect(() => service.calculateStreak('a', [{ date: '2026-03-08', completed: true }, { date: '2026-03-09', completed: true }], 'America/New_York', 3)).not.toThrow();
  });

  it('awards milestones based on streak length', () => {
    const logs = Array.from({ length: 30 }, (_, i) => ({ date: `2026-04-${String(i + 1).padStart(2, '0')}`, completed: true }));
    const result = service.calculateStreak('m', logs);
    expect(result.milestonesUnlocked).toContain('bronze-7');
  });
});
