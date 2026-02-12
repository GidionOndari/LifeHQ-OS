import React, { createContext, useContext, useMemo } from 'react';
import { BiometricAuth } from '../auth/BiometricAuth';
import { ManifestService } from './ManifestService';

export interface SafetyPolicy {
  discreetMode: boolean;
  discreetIconSet: 'calculator' | 'weather' | 'notes';
  lockedModules: string[];
  appLockEnabled: boolean;
  autoLockDelay: number;
  biometricEnabled: boolean;
  blurAppSwitcher: boolean;
  version: number;
}

export type AccessResult = 'granted' | 'denied';

const DB_NAME = 'lifehq-safety';
const STORE = 'policy';

export class SafetyPolicyService {
  private static instance: SafetyPolicyService | null = null;
  private policy: SafetyPolicy;
  private auditLogKey = 'lifehq.safety.audit';

  static getInstance(): SafetyPolicyService {
    if (!this.instance) this.instance = new SafetyPolicyService();
    return this.instance;
  }

  constructor() {
    this.policy = { discreetMode: false, discreetIconSet: 'calculator', lockedModules: [], appLockEnabled: true, autoLockDelay: 5, biometricEnabled: false, blurAppSwitcher: true, version: 1 };
  }

  private async openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async sign(payload: SafetyPolicy): Promise<string> {
    const data = new TextEncoder().encode(JSON.stringify(payload));
    const digest = await crypto.subtle.digest('SHA-256', data);
    return btoa(String.fromCharCode(...new Uint8Array(digest)));
  }

  async loadPolicy(): Promise<SafetyPolicy> {
    const db = await this.openDb();
    const record = await new Promise<any>((resolve) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get('active');
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });

    if (!record) {
      await this.persistPolicy(this.policy);
      return this.policy;
    }

    const expected = await this.sign(record.policy);
    if (expected !== record.signature) {
      await this.factoryReset();
      return this.policy;
    }

    this.policy = record.policy as SafetyPolicy;
    return this.policy;
  }

  async persistPolicy(policy: SafetyPolicy): Promise<void> {
    const db = await this.openDb();
    const signature = await this.sign(policy);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ id: 'active', policy, signature, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    this.policy = policy;
  }

  async factoryReset(): Promise<void> {
    const db = await this.openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    this.policy = { discreetMode: false, discreetIconSet: 'calculator', lockedModules: [], appLockEnabled: true, autoLockDelay: 5, biometricEnabled: false, blurAppSwitcher: true, version: 1 };
    await this.persistPolicy(this.policy);
  }

  async enforcePolicy(): Promise<void> {
    await ManifestService.updateManifest(this.policy.discreetMode, this.policy.discreetIconSet);
    if (this.policy.blurAppSwitcher) document.body.classList.add('safety-blur-enabled');
  }

  startAuditLogging(): void {
    window.addEventListener('visibilitychange', () => {
      const raw = localStorage.getItem(this.auditLogKey);
      const log = raw ? JSON.parse(raw) : [];
      log.push({ type: 'visibility', state: document.visibilityState, at: Date.now() });
      localStorage.setItem(this.auditLogKey, JSON.stringify(log.slice(-1000)));
    });
  }

  async isModuleAccessible(module: string): Promise<boolean> {
    const locked = this.policy.lockedModules.includes(module);
    if (!locked) return true;
    if (this.policy.biometricEnabled) {
      const auth = await BiometricAuth.authenticate(`Access ${module}`);
      return auth.ok;
    }
    return sessionStorage.getItem('lifehq.authenticated') === 'true';
  }

  async logAccessAttempt(module: string, result: AccessResult, method: string): Promise<void> {
    const raw = localStorage.getItem(this.auditLogKey);
    const list = raw ? JSON.parse(raw) as Array<Record<string, unknown>> : [];
    list.push({ module, result, method, at: Date.now() });
    localStorage.setItem(this.auditLogKey, JSON.stringify(list.slice(-500)));
  }

  getPolicy(): SafetyPolicy {
    return this.policy;
  }
}

const SafetyPolicyContext = createContext<SafetyPolicyService | null>(null);

export function SafetyPolicyProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const value = useMemo(() => SafetyPolicyService.getInstance(), []);
  return <SafetyPolicyContext.Provider value={value}>{children}</SafetyPolicyContext.Provider>;
}

export function useSafetyPolicy(): SafetyPolicyService {
  const ctx = useContext(SafetyPolicyContext);
  if (!ctx) throw new Error('useSafetyPolicy must be used within SafetyPolicyProvider');
  return ctx;
}

export function withSafetyGuard<T extends object>(Component: React.ComponentType<T>, moduleName: string): React.FC<T> {
  return function Wrapped(props: T) {
    const policy = useSafetyPolicy();
    const [allowed, setAllowed] = React.useState(false);
    React.useEffect(() => {
      policy.isModuleAccessible(moduleName).then(setAllowed);
    }, [policy]);
    if (!allowed) return <div role='alert'>Module locked</div>;
    return <Component {...props} />;
  };
}
