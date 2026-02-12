import { useMemo, useState } from 'react';
import { BiometricAuth } from '../core/auth/BiometricAuth';

export function LockScreen(): JSX.Element {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const maxAttempts = 3;
  const isLocked = lockedUntil !== null && Date.now() < lockedUntil;
  const remaining = useMemo(() => (lockedUntil ? Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000)) : 0), [lockedUntil]);

  const submitPin = (): void => {
    if (isLocked) return;
    const saved = localStorage.getItem('lifehq.passcode') ?? '1234';
    if (pin === saved) {
      sessionStorage.setItem('lifehq.authenticated', 'true');
      const from = sessionStorage.getItem('lifehq.lock.returnTo') ?? '/';
      window.location.hash = from.startsWith('#') ? from.slice(1) : from;
      return;
    }
    const next = attempts + 1;
    setAttempts(next);
    setError('Incorrect passcode');
    if (next >= maxAttempts) {
      setLockedUntil(Date.now() + 30000);
      setAttempts(0);
    }
  };

  const tryBiometric = async (): Promise<void> => {
    const result = await BiometricAuth.authenticate('Unlock LifeHQ');
    if (result.ok) {
      sessionStorage.setItem('lifehq.authenticated', 'true');
      const from = sessionStorage.getItem('lifehq.lock.returnTo') ?? '/';
      window.location.hash = from.startsWith('#') ? from.slice(1) : from;
    } else {
      setError('Biometric authentication failed');
    }
  };

  return (
    <main aria-label='Lock screen'>
      <h1>Unlock LifeHQ</h1>
      <p>Enter 4-8 digit passcode.</p>
      <input
        inputMode='numeric'
        value={pin}
        maxLength={8}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '').slice(0, 8);
          setPin(v);
          if (v.length >= 4) setTimeout(submitPin, 0);
        }}
      />
      <button onClick={submitPin} disabled={isLocked}>Unlock</button>
      <button onClick={tryBiometric} disabled={isLocked}>Use biometric</button>
      <button onClick={() => window.location.hash = '/settings'}>Account recovery</button>
      {isLocked && <p role='alert'>Too many attempts. Try again in {remaining}s.</p>}
      {error && <p role='alert'>{error}</p>}
    </main>
  );
}
