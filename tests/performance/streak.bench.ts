import { describe, it, expect } from 'vitest';
import { performance } from 'node:perf_hooks';
import { StreakService } from '../../src/core/services/StreakService';

describe('streak perf', () => {
  it('1000 habits x logs under budget', () => {
    const s = new StreakService();
    const logs = Array.from({ length: 10000 }, (_, i) => ({ date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`, completed: i % 2 === 0 }));
    const t0 = performance.now();
    s.calculateStreak('bench', logs);
    const dt = performance.now() - t0;
    expect(dt).toBeLessThan(100);
  });
});
