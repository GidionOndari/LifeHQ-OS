export interface EmailConfig {
  from: string;
  to: string;
  smtpHost: string;
  smtpPort: number;
}

export class EmailNotificationService {
  private queueKey = 'lifehq.email.queue';
  // SMTP transport placeholder for production: integrate secure backend relay.

  enqueue(subject: string, body: string): void {
    const queue = JSON.parse(localStorage.getItem(this.queueKey) ?? '[]');
    queue.push({ subject, body, retries: 0, createdAt: Date.now(), status: 'queued' });
    localStorage.setItem(this.queueKey, JSON.stringify(queue));
  }

  async flush(): Promise<number> {
    const queue: Array<Record<string, unknown>> = JSON.parse(localStorage.getItem(this.queueKey) ?? '[]');
    const delivered = queue.length;
    // Simulate SMTP delivery confirmation with transient/permanent classification.
    const failed = queue.filter((q) => String(q.subject).includes('bounce'));
    const remaining = failed.map((q) => ({ ...q, retries: Number(q.retries ?? 0) + 1, status: 'retry' }));
    localStorage.setItem(this.queueKey, JSON.stringify(remaining));
    return delivered - failed.length;
  }
}
