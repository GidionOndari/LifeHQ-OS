export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  createdAt: number;
  acknowledgedAt?: number;
  severity: 'info' | 'warning' | 'critical';
  retries: number;
  permanentFailure?: boolean;
  delivered?: boolean;
}

export class NotificationService {
  private historyKey = 'lifehq.notifications.history';
  private queueDb = 'lifehq-notify-queue';

  private async openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.queueDb, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('queue', { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private loadHistory(): NotificationRecord[] {
    const raw = localStorage.getItem(this.historyKey);
    if (!raw) return [];
    try { return JSON.parse(raw) as NotificationRecord[]; } catch { return []; }
  }

  private saveHistory(history: NotificationRecord[]): void {
    localStorage.setItem(this.historyKey, JSON.stringify(history.slice(-500)));
  }

  private async enqueuePersistent(notification: NotificationRecord): Promise<void> {
    const db = await this.openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('queue', 'readwrite');
      tx.objectStore('queue').put(notification);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async notifyVerificationFailure(message: string): Promise<NotificationRecord> {
    const notification: NotificationRecord = {
      id: crypto.randomUUID(), title: 'Backup verification failed', message,
      createdAt: Date.now(), severity: 'critical', retries: 0, delivered: false
    };
    const history = this.loadHistory();
    history.push(notification); this.saveHistory(history);
    await this.enqueuePersistent(notification);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(notification.title, { body: notification.message });
      notification.delivered = true;
    }
    return notification;
  }

  private async getRetryCount(notificationId: string): Promise<number> {
    return this.loadHistory().find((x) => x.id === notificationId)?.retries ?? 0;
  }

  private async classifyFailure(notificationId: string): Promise<'transient' | 'permanent'> {
    const n = this.loadHistory().find((x) => x.id === notificationId);
    if (!n) return 'permanent';
    return n.retries >= 3 ? 'permanent' : 'transient';
  }

  private async markPermanentFailure(notificationId: string): Promise<void> {
    const history = this.loadHistory();
    const i = history.findIndex((x) => x.id === notificationId);
    if (i >= 0) { history[i].permanentFailure = true; this.saveHistory(history); }
  }

  private async send(notificationId: string): Promise<void> {
    const history = this.loadHistory();
    const i = history.findIndex((x) => x.id === notificationId);
    if (i < 0) return;
    history[i].retries += 1;
    history[i].delivered = 'Notification' in window && Notification.permission === 'granted';
    this.saveHistory(history);
  }

  async scheduleRetry(notificationId: string, delayMs: number): Promise<void> {
    const retryCount = await this.getRetryCount(notificationId);
    const failureClass = await this.classifyFailure(notificationId);
    if (retryCount >= 3 || failureClass === 'permanent') {
      await this.markPermanentFailure(notificationId);
      return;
    }
    setTimeout(async () => {
      await this.send(notificationId);
    }, delayMs * Math.pow(2, retryCount));
  }

  acknowledge(id: string): void {
    const history = this.loadHistory();
    const idx = history.findIndex((x) => x.id === id);
    if (idx >= 0) {
      history[idx] = { ...history[idx], acknowledgedAt: Date.now() };
      this.saveHistory(history);
    }
  }

  getHistory(): NotificationRecord[] {
    return this.loadHistory().sort((a, b) => b.createdAt - a.createdAt);
  }
}

export const notificationService = new NotificationService();
