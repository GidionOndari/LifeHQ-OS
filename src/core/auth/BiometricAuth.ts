export type AuthMethod = 'biometric' | 'pin';

export class BiometricAuth {
  static async isSupported(): Promise<boolean> {
    return typeof window !== 'undefined' && 'PublicKeyCredential' in window && 'credentials' in navigator;
  }

  private static async getUserId(): Promise<string> {
    return localStorage.getItem('lifehq.user.id') ?? 'lifehq-user';
  }

  static async isPlatformAuthenticatorAvailable(): Promise<boolean> {
    if (!('PublicKeyCredential' in window)) return false;
    return Boolean(await (PublicKeyCredential as any).isUserVerifyingPlatformAuthenticatorAvailable?.());
  }

  static async enroll(): Promise<boolean> {
    if (!await this.isSupported()) {
      throw new Error('Biometric authentication not supported');
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { id: window.location.hostname, name: 'LifeHQ' },
        user: {
          id: crypto.getRandomValues(new Uint8Array(16)),
          name: await this.getUserId(),
          displayName: 'LifeHQ User'
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'required'
        },
        timeout: 60000,
        attestation: 'none'
      }
    } as CredentialCreationOptions);

    return !!credential;
  }

  static async authenticate(reason: string): Promise<{ ok: boolean; method: AuthMethod; reason: string }> {
    if (await this.isSupported()) {
      try {
        await navigator.credentials.get({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            userVerification: 'required',
            timeout: 30000,
            rpId: location.hostname
          }
        } as CredentialRequestOptions);
        return { ok: true, method: 'biometric', reason };
      } catch {
        return { ok: false, method: 'biometric', reason };
      }
    }
    return { ok: false, method: 'pin', reason };
  }
}
