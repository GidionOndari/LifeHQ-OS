export type IsoDate = string;
export interface BaseEntity { id: string; createdAt: number; updatedAt: number; _sync: { lastModified: number; deviceId: string; version: number; deleted: boolean }; _validation: { validatedAt: number; validatorVersion: string }; }
export type Milestone = 'bronze-7'|'silver-30'|'gold-90'|'platinum-365'|'diamond-1000';
export interface StreakResult { currentStreak:number; bestStreak:number; lastCompletedDate: IsoDate | null; milestonesUnlocked: Milestone[]; }
export interface RecalculationReport { processed:number; updated:number; errors:string[]; }
export interface Mutation { id:string; table:string; type:'upsert'|'delete'; payload:Record<string, unknown>; timestamp:number; vector:number; }
export interface SyncResult { processed:number; failed:number; conflicts:number; }
export interface SyncStatus { queueLength:number; lastSyncAt:number|null; online:boolean; }
export interface EncryptedData { cipherText:string; iv:string; salt:string; }
export interface EncryptedExport { metadata:{ encrypted:true; createdAt:number }; payload:string; }
