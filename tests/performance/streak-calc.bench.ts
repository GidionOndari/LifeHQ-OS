import { describe, it, expect } from 'vitest';
import { performance } from 'node:perf_hooks';
import { StreakService } from '../../src/core/services/StreakService';

describe('streak benchmark', () => {
  it('calculates large streak sets under budget', () => {
    const service = new StreakService();
    const logs = Array.from({ length: 10000 }, (_, i) => ({ date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`, completed: i % 2 === 0 }));
    const start = performance.now();
    service.calculateStreak('bench', logs);
    const end = performance.now();
    expect(end - start).toBeLessThan(100);
  });
});
