import Dexie, { type Table } from 'dexie';

export type SyncMeta = {
  vectorClock: Record<string, number>;
  lastModified: number;
  deviceId: string;
  deleted: boolean;
};

export type EncryptionMeta = {
  key_version: string;
  encrypted_at: number;
  rotated_from: string | null;
};

export class LifeHQDB extends Dexie {
  moodLogs!: Table<Record<string, unknown>, string>;
  microWins!: Table<Record<string, unknown>, string>;
  incomeSources!: Table<Record<string, unknown>, string>;
  incomeEntries!: Table<Record<string, unknown>, string>;
  expenseCategories!: Table<Record<string, unknown>, string>;
  expenseEntries!: Table<Record<string, unknown>, string>;
  budgetItems!: Table<Record<string, unknown>, string>;
  routineBlocks!: Table<Record<string, unknown>, string>;
  routineActivities!: Table<Record<string, unknown>, string>;
  routineLogs!: Table<Record<string, unknown>, string>;
  habits!: Table<Record<string, unknown>, string>;
  habitLogs!: Table<Record<string, unknown>, string>;
  goals!: Table<Record<string, unknown>, string>;
  goalMilestones!: Table<Record<string, unknown>, string>;
  ideas!: Table<Record<string, unknown>, string>;
  weeklyReviews!: Table<Record<string, unknown>, string>;
  addictionCheckIns!: Table<Record<string, unknown>, string>;
  triggerLogs!: Table<Record<string, unknown>, string>;
  streakSnapshots!: Table<Record<string, unknown>, string>;
  computedInsights!: Table<Record<string, unknown>, string>;
  userPreferences!: Table<Record<string, unknown>, string>;
  syncQueue!: Table<Record<string, unknown>, string>;
  wellnessNotes!: Table<Record<string, unknown>, string>;
  encryptionKeyMetadata!: Table<Record<string, unknown>, number>;
  syncTelemetry!: Table<Record<string, unknown>, string>;

  constructor() {
    super('lifehq-db');
    this.version(1).stores({
      moodLogs: 'id,date,timestamp,moodScore,_sync.lastModified,_sync.deviceId',
      microWins: 'id,date,category,impact,_sync.lastModified,_sync.deviceId',
      incomeSources: 'id,name,active,archived,_sync.lastModified,_sync.deviceId',
      incomeEntries: 'id,date,sourceId,status,amount,_sync.lastModified,_sync.deviceId',
      expenseCategories: 'id,name,type,parentCategoryId,_sync.lastModified,_sync.deviceId',
      expenseEntries: 'id,date,categoryId,amount,incomeSourceId,recurringId,_sync.lastModified,_sync.deviceId',
      budgetItems: 'id,categoryId,period,priority,_sync.lastModified,_sync.deviceId',
      routineBlocks: 'id,name,orderIndex,startTime,endTime,_sync.lastModified,_sync.deviceId',
      routineActivities: 'id,blockId,orderIndex,streakEnabled,_sync.lastModified,_sync.deviceId',
      routineLogs: 'id,activityId,date,completed,_sync.lastModified,_sync.deviceId',
      habits: 'id,name,domain,status,statusChangedAt,_sync.lastModified,_sync.deviceId',
      habitLogs: 'id,habitId,date,value,_sync.lastModified,_sync.deviceId',
      goals: 'id,title,constellation,targetDate,isCompleted,_sync.lastModified,_sync.deviceId',
      goalMilestones: 'id,goalId,completed,targetValue,_sync.lastModified,_sync.deviceId',
      ideas: 'id,title,isNurtured,lastWateredAt,isArchived,_sync.lastModified,_sync.deviceId',
      weeklyReviews: 'id,weekStartDate,overallGrade,_sync.lastModified,_sync.deviceId',
      addictionCheckIns: 'id,date,status,_sync.lastModified,_sync.deviceId',
      triggerLogs: 'id,checkInId,type,_sync.lastModified,_sync.deviceId',
      streakSnapshots: 'id,entityType,entityId,currentStreak,bestStreak,lastCompletedDate,_sync.lastModified,_sync.deviceId',
      computedInsights: 'id,period,insightType,isRead,isStarred,_sync.lastModified,_sync.deviceId',
      userPreferences: 'id,themeMode,primaryPalette,currency,_sync.lastModified,_sync.deviceId',
      syncQueue: 'id,table,type,timestamp,vector,status,attemptCount,nextRetry,entityType',
      wellnessNotes: 'id,date,encryptionKeyVersion,_sync.lastModified,_sync.deviceId',
      encryptionKeyMetadata: '++id,key_fingerprint,created_at,last_used,iteration_count,algorithm,status',
      syncTelemetry: 'id,type,timestamp,deviceId,sessionId'
    });
  }
}

export const db = new LifeHQDB();
