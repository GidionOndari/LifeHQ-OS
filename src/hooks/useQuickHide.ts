import { useCallback, useEffect, useState } from 'react';

export const useQuickHide = (): { hide: () => void; restore: () => Promise<void>; isHidden: boolean } => {
  const [isHidden, setIsHidden] = useState(false);
  const settings = { biometricEnabled: localStorage.getItem('lifehq-biometric') === 'true' };

  const hide = useCallback(() => {
    sessionStorage.setItem('lifehq-return-path', window.location.hash);
    sessionStorage.setItem('lifehq-hide-timestamp', Date.now().toString());
    sessionStorage.setItem('lifehq-memory-cleared', 'true');
    if (settings.biometricEnabled) {
      sessionStorage.setItem('lifehq-require-auth-on-restore', 'true');
    }
    window.location.hash = '#/discreet';
    setIsHidden(true);
    document.title = 'Home';
  }, [settings.biometricEnabled]);

  const authenticateWithBiometric = async (): Promise<boolean> => {
    return localStorage.getItem('lifehq-biometric-mock-result') !== 'false';
  };

  const restore = useCallback(async () => {
    const requireAuth = sessionStorage.getItem('lifehq-require-auth-on-restore');
    if (requireAuth === 'true') {
      const authenticated = await authenticateWithBiometric();
      if (!authenticated) return;
      sessionStorage.removeItem('lifehq-require-auth-on-restore');
    }

    const returnPath = sessionStorage.getItem('lifehq-return-path');
    if (returnPath) {
      window.location.hash = returnPath;
      sessionStorage.removeItem('lifehq-return-path');
    }
    sessionStorage.removeItem('lifehq-hide-timestamp');
    setIsHidden(false);
  }, []);

  useEffect(() => {
    let lastShake = 0;
    let shakeCount = 0;
    const handleMotion = (event: DeviceMotionEvent): void => {
      const acceleration = event.accelerationIncludingGravity;
      if (!acceleration) return;
      const now = Date.now();
      const delta = now - lastShake;
      if (delta <= 100) return;
      const x = acceleration.x ?? 0;
      const y = acceleration.y ?? 0;
      const z = acceleration.z ?? 0;
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      if (magnitude > 15) {
        shakeCount += 1;
        if (shakeCount >= 3 && !isHidden) {
          hide();
          shakeCount = 0;
        }
        lastShake = now;
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [hide, isHidden]);

  return { hide, restore, isHidden };
};
