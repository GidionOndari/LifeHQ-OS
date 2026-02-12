export interface PushPreferences {
  enabled: boolean;
  endpoint?: string;
}

export class PushNotificationService {
  private key = 'lifehq.push.preferences';

  static async generateVAPIDKeys(): Promise<{ publicKey: string; privateKey: string }> {
    const keyPair = await crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      ['deriveKey', 'deriveBits']
    );

    const publicKey = await crypto.subtle.exportKey('raw', keyPair.publicKey);
    const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

    return {
      publicKey: btoa(String.fromCharCode(...new Uint8Array(publicKey))),
      privateKey: btoa(String.fromCharCode(...new Uint8Array(privateKey)))
    };
  }

  getPreferences(): PushPreferences {
    return JSON.parse(localStorage.getItem(this.key) ?? '{"enabled":false}');
  }

  setPreferences(pref: PushPreferences): void {
    localStorage.setItem(this.key, JSON.stringify(pref));
  }

  async subscribe(): Promise<PushSubscription | null> {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: new Uint8Array(65) });
    this.setPreferences({ enabled: true, endpoint: sub.endpoint });
    return sub;
  }
}
