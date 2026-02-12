import { describe, it, expect } from 'vitest';
import { MoodLogSchema } from '../../src/core/validation/schemas';

describe('validation', () => {
  it('validates mood', () => {
    const now = Date.now();
    const parsed = MoodLogSchema.parse({ id: crypto.randomUUID(), date:'2026-02-12', timestamp: now, moodScore:7, moodTags:['calm'], createdAt: now, updatedAt: now, _sync:{ lastModified:now, deviceId:'d', version:1, deleted:false }, _validation:{ validatedAt:now, validatorVersion:'1' } });
    expect(parsed.moodScore).toBe(7);
  });
});
