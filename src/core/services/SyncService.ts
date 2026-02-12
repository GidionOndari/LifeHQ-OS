import { db } from '../db/schema';
import type { Mutation, SyncResult, SyncStatus } from '../types';

type SyncQueueItem = Record<string, unknown> & { id: string; status?: string; attemptCount?: number; nextRetry?: number; entityType?: string; payload: Record<string, unknown> };
type VectorClockResolution = 'local' | 'remote' | 'concurrent';

type ConflictPolicy = {
  strategy: 'lastWriteWins' | 'merge' | 'conservative' | 'userChoice';
  deletedWins: boolean;
  mergeFields?: string[];
  mergeOperator?: 'sum' | 'concatenate' | 'average';
  conservativeField?: string;
  conservativeOperator?: 'max' | 'min';
  requireUserConfirmation?: boolean;
};

const CONFLICT_POLICIES: Record<string, ConflictPolicy> = {
  habit: { strategy: 'lastWriteWins', deletedWins: false, mergeFields: [] },
  habitLog: { strategy: 'merge', deletedWins: false, mergeFields: ['value', 'qualityRating'], mergeOperator: 'sum' },
  addictionCheckIn: { strategy: 'merge', deletedWins: false, mergeFields: ['notes', 'triggerContext'], mergeOperator: 'concatenate', requireUserConfirmation: true },
  expenseEntry: { strategy: 'conservative', deletedWins: false, conservativeField: 'amount', conservativeOperator: 'max' },
  weeklyReview: { strategy: 'userChoice', deletedWins: false, requireUserConfirmation: true },
  goal: { strategy: 'merge', deletedWins: true, mergeFields: ['progressValue', 'notes'], mergeOperator: 'average' }
};

const scrubPII = (payload: Record<string, unknown>): Record<string, unknown> => {
  const clone = { ...payload };
  ['notes', 'content', 'description', 'location', 'trigger_context'].forEach((k) => {
    if (k in clone) clone[k] = '[redacted]';
  });
  return clone;
};

export class SyncService {
  private lastSyncAttempt: number | null = null;
  private lastSyncSuccess: number | null = null;
  private failures = 0;
  private readonly sessionId = crypto.randomUUID();
  private readonly deviceId = (localStorage.getItem('lifehq.deviceId') ?? crypto.randomUUID());
  private telemetryEnabled = false;

  constructor() {
    localStorage.setItem('lifehq.deviceId', this.deviceId);
  }

  private async trackSyncEvent(eventType: string, metadata: Record<string, unknown>): Promise<void> {
    const event = {
      id: crypto.randomUUID(),
      type: eventType,
      timestamp: Date.now(),
      metadata,
      deviceId: this.deviceId,
      sessionId: this.sessionId
    };

    await db.syncTelemetry.put(event as Record<string, unknown>);

    if (this.telemetryEnabled) {
      // Placeholder for opt-in external telemetry transport.
      void event;
    }
  }

  async queueMutation(operation: Mutation): Promise<void> {
    await db.syncQueue.put({ ...operation, payload: scrubPII(operation.payload), status: 'pending', attemptCount: 0, nextRetry: Date.now() } as unknown as Record<string, unknown>);
    await this.trackSyncEvent('queue_depth', { table: operation.table, queueDepth: await db.syncQueue.count() });
  }

  async processSyncQueue(): Promise<SyncResult> {
    this.lastSyncAttempt = Date.now();
    const queue = (await db.syncQueue.orderBy('timestamp').toArray()) as SyncQueueItem[];
    let processed = 0;
    let failed = 0;
    let conflicts = 0;

    await db.transaction('rw', db.syncQueue, async () => {
      for (const item of queue) {
        const started = Date.now();
        try {
          const table = (db as unknown as Record<string, { put: (value: unknown) => Promise<unknown>; delete: (id: string) => Promise<unknown> }>)[String(item.table)];
          if (!table) throw new Error('unknown-table');
          await db.syncQueue.update(item.id, { status: 'processing' });

          if (item.type === 'upsert') await table.put(item.payload);
          if (item.type === 'delete') await table.delete(String(item.payload.id));

          await db.syncQueue.delete(item.id);
          processed += 1;
          await this.trackSyncEvent('resolution_time_ms', { itemId: item.id, duration: Date.now() - started });
        } catch (error) {
          failed += 1;
          conflicts += 1;
          this.failures += 1;
          const msg = error instanceof Error ? error.message : 'sync-error';
          this.scheduleRetry({ ...item, error: msg });
          await this.trackSyncEvent('retry_attempts', { itemId: item.id, attempts: Number(item.attemptCount ?? 0) + 1, error: msg });
        }
      }
    });

    if (failed === 0) this.lastSyncSuccess = Date.now();
    await this.trackSyncEvent('conflict_count', { count: conflicts });
    return { processed, failed, conflicts };
  }

  private entityType(local: Record<string, unknown>, remote: Record<string, unknown>): string {
    return String(local.entityType ?? remote.entityType ?? 'default');
  }

  validateVectorClock(local: Record<string, unknown>, remote: Record<string, unknown>): VectorClockResolution {
    const localClock = ((local._sync as Record<string, unknown> | undefined)?.vectorClock ?? {}) as Record<string, number>;
    const remoteClock = ((remote._sync as Record<string, unknown> | undefined)?.vectorClock ?? {}) as Record<string, number>;

    let localDominates = true;
    let remoteDominates = true;

    for (const [device, version] of Object.entries(localClock)) {
      if ((remoteClock[device] ?? 0) > Number(version)) localDominates = false;
    }

    for (const [device, version] of Object.entries(remoteClock)) {
      if ((localClock[device] ?? 0) > Number(version)) remoteDominates = false;
    }

    if (localDominates && !remoteDominates) return 'local';
    if (remoteDominates && !localDominates) return 'remote';
    return 'concurrent';
  }

  private mergeField(localValue: unknown, remoteValue: unknown, operator: ConflictPolicy['mergeOperator']): unknown {
    if (operator === 'sum') return Number(localValue ?? 0) + Number(remoteValue ?? 0);
    if (operator === 'average') return (Number(localValue ?? 0) + Number(remoteValue ?? 0)) / 2;
    if (operator === 'concatenate') return `${String(remoteValue ?? '')}\n${String(localValue ?? '')}`.trim();
    return localValue ?? remoteValue;
  }

  resolveConflict(local: Record<string, unknown>, remote: Record<string, unknown>): Record<string, unknown> {
    const type = this.entityType(local, remote);
    const policy = CONFLICT_POLICIES[type] ?? { strategy: 'lastWriteWins', deletedWins: false };

    const localDeleted = Boolean((local._sync as Record<string, unknown> | undefined)?.deleted);
    const remoteDeleted = Boolean((remote._sync as Record<string, unknown> | undefined)?.deleted);
    if (policy.deletedWins && (localDeleted || remoteDeleted)) {
      return localDeleted ? local : remote;
    }

    const causality = this.validateVectorClock(local, remote);
    if (causality === 'local') return local;
    if (causality === 'remote') return remote;

    if (policy.strategy === 'conservative' && policy.conservativeField) {
      const localValue = Number(local[policy.conservativeField] ?? 0);
      const remoteValue = Number(remote[policy.conservativeField] ?? 0);
      if (policy.conservativeOperator === 'min') return localValue <= remoteValue ? local : remote;
      return localValue >= remoteValue ? local : remote;
    }

    if (policy.strategy === 'merge' && policy.mergeFields?.length) {
      const merged: Record<string, unknown> = { ...remote, ...local };
      for (const field of policy.mergeFields) {
        merged[field] = this.mergeField(local[field], remote[field], policy.mergeOperator);
      }
      return merged;
    }

    const lv = Number(local._syncVersion ?? local.updatedAt ?? 0);
    const rv = Number(remote._syncVersion ?? remote.updatedAt ?? 0);
    return lv >= rv ? local : remote;
  }

  scheduleRetry(item: SyncQueueItem): void {
    const maxAttempts = 5;
    const baseDelay = 1000;
    const attempts = Number(item.attemptCount ?? 0);
    if (attempts >= maxAttempts) {
      void db.syncQueue.put({ ...item, status: 'failed_permanent' });
      void this.trackSyncEvent('permanent_failures', { itemId: item.id, attempts });
      return;
    }
    const nextRetry = Date.now() + baseDelay * Math.pow(2, attempts);
    void db.syncQueue.put({ ...item, status: 'pending', attemptCount: attempts + 1, nextRetry });
  }

  async getQueueDepthByEntity(): Promise<Record<string, number>> {
    const queue = (await db.syncQueue.toArray()) as SyncQueueItem[];
    return queue.reduce<Record<string, number>>((acc, item) => {
      const t = String(item.entityType ?? 'unknown');
      acc[t] = (acc[t] ?? 0) + 1;
      return acc;
    }, {});
  }

  async calculateFailureRate(): Promise<number> {
    const queue = await db.syncQueue.count();
    return queue === 0 ? 0 : this.failures / queue;
  }

  private calculateNextRetry(queue: SyncQueueItem[]): number | null {
    const now = Date.now();
    const retries = queue.map((x) => Number(x.nextRetry ?? 0)).filter((x) => x > now).sort((a, b) => a - b);
    return retries.length ? retries[0] - now : null;
  }

  private getOldestItemAge(queue: SyncQueueItem[]): number {
    if (!queue.length) return 0;
    const oldest = Math.min(...queue.map((q) => Number(q.timestamp ?? Date.now())));
    return Date.now() - oldest;
  }

  async getSyncStatus(): Promise<SyncStatus & { queueDepth: number; processingCount: number; failedCount: number; queueDepthByEntity: Record<string, number>; failureRate: number; lastSyncAttempt: number | null; lastSyncSuccess: number | null; nextRetryIn: number | null; totalQueued: number; oldestItemAge: number }> {
    const queue = (await db.syncQueue.toArray()) as SyncQueueItem[];
    const pending = queue.filter((i) => (i.status ?? 'pending') === 'pending');
    const processing = queue.filter((i) => i.status === 'processing');
    const failed = queue.filter((i) => i.status === 'failed' || i.status === 'failed_permanent');

    return {
      queueLength: queue.length,
      queueDepth: pending.length,
      processingCount: processing.length,
      failedCount: failed.length,
      queueDepthByEntity: await this.getQueueDepthByEntity(),
      failureRate: await this.calculateFailureRate(),
      lastSyncAttempt: this.lastSyncAttempt,
      lastSyncSuccess: this.lastSyncSuccess,
      nextRetryIn: this.calculateNextRetry(queue),
      totalQueued: queue.length,
      oldestItemAge: this.getOldestItemAge(queue),
      lastSyncAt: this.lastSyncSuccess,
      online: navigator.onLine
    };
  }
}
