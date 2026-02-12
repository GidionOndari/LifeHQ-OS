import { db } from '../db/schema';
import type { Milestone, RecalculationReport, StreakResult } from '../types';

const milestoneMap: Record<Milestone, number> = { 'bronze-7':1, 'silver-30':2, 'gold-90':3, 'platinum-365':3, 'diamond-1000':3 };

export class StreakService {
  calculateStreak(entityId: string, logs: Array<{date: string; completed: boolean}>, userTimezone = 'UTC', cutoffHour = 3): StreakResult {
    void entityId; void userTimezone;
    const days = logs.filter((l) => l.completed).map((l) => l.date).sort();
    let best = 0; let run = 0; let prev: Date | null = null;
    for (const d of days) {
      const dt = new Date(`${d}T${String(cutoffHour).padStart(2,'0')}:00:00`);
      if (!prev) run = 1;
      else run = (dt.getTime() - prev.getTime()) / 86400000 === 1 ? run + 1 : 1;
      best = Math.max(best, run); prev = dt;
    }
    let current = 0; const today = new Date(); today.setHours(cutoffHour,0,0,0);
    for (let i = days.length - 1; i >= 0; i -= 1) {
      const d = new Date(`${days[i]}T${String(cutoffHour).padStart(2,'0')}:00:00`);
      const expected = new Date(today); expected.setDate(today.getDate() - current);
      if (d.toDateString() === expected.toDateString()) current += 1; else break;
    }
    const milestones = (['bronze-7','silver-30','gold-90','platinum-365','diamond-1000'] as Milestone[]).filter((m)=>current >= Number(m.split('-')[1]));
    return { currentStreak: current, bestStreak: best, lastCompletedDate: days.at(-1) ?? null, milestonesUnlocked: milestones };
  }

  async applyFreezeToken(entityId: string, date: string, reason?: string): Promise<void> {
    const snap = await db.streakSnapshots.where('entityId').equals(entityId).first();
    if (!snap) return;
    const available = Number(snap.freezeTokensAvailable ?? 0);
    if (available <= 0) throw new Error('No freeze tokens available');
    await db.streakSnapshots.update(String(snap.id), { freezeTokensAvailable: available - 1, freezeTokensUsed: Number(snap.freezeTokensUsed ?? 0) + 1, freezeReason: reason ?? 'manual', frozenDate: date });
  }

  async awardFreezeToken(entityId: string, milestone: string): Promise<number> {
    const amount = milestoneMap[milestone as Milestone] ?? 0;
    const snap = await db.streakSnapshots.where('entityId').equals(entityId).first();
    if (!snap) return 0;
    const next = Math.min(3, Number(snap.freezeTokensAvailable ?? 0) + amount);
    await db.streakSnapshots.update(String(snap.id), { freezeTokensAvailable: next, freezeTokensEarned: Number(snap.freezeTokensEarned ?? 0) + amount });
    return next;
  }

  async detectAndApplyAutoFreeze(userId: string, date: string): Promise<string[]> {
    void userId;
    const recentMood = await db.moodLogs.where('date').equals(date).toArray();
    const low = recentMood.some((m) => Number(m.moodScore ?? 10) <= 3);
    if (!low) return [];
    const rows = await db.streakSnapshots.toArray();
    const applied: string[] = [];
    for (const s of rows) {
      if (Number(s.freezeTokensAvailable ?? 0) > 0) { await this.applyFreezeToken(String(s.entityId), date, 'auto-illness'); applied.push(String(s.entityId)); }
    }
    return applied;
  }

  async recalculateAllStreaks(): Promise<RecalculationReport> {
    const snapshots = await db.streakSnapshots.toArray();
    const habitLogs = await db.habitLogs.toArray();
    const report: RecalculationReport = { processed: snapshots.length, updated: 0, errors: [] };
    for (const s of snapshots) {
      try {
        const logs = habitLogs.filter((h) => String(h.habitId) === String(s.entityId)).map((h) => ({ date: String(h.date), completed: Number(h.value ?? 0) > 0 }));
        const result = this.calculateStreak(String(s.entityId), logs);
        await db.streakSnapshots.update(String(s.id), { currentStreak: result.currentStreak, bestStreak: Math.max(Number(s.bestStreak ?? 0), result.bestStreak), lastCompletedDate: result.lastCompletedDate });
        report.updated += 1;
      } catch (e) { report.errors.push((e as Error).message); }
    }
    return report;
  }
}
