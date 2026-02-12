import { describe, it, expect } from 'vitest';
import { StreakService } from '../../src/core/services/StreakService';

describe('StreakService', () => {
  it('calculates streak', () => {
    const s = new StreakService();
    const r = s.calculateStreak('h1', [{ date: '2026-02-10', completed: true }, { date: '2026-02-11', completed: true }]);
    expect(r.bestStreak).toBeGreaterThanOrEqual(2);
  });
});
