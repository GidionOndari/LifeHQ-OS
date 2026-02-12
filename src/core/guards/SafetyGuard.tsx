import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSafetyPolicy } from '../services/SafetyPolicyService';

interface SafetyGuardProps {
  children: ReactNode;
  moduleName: string;
}

export function SafetyGuard({ children, moduleName }: SafetyGuardProps): JSX.Element {
  const policy = useSafetyPolicy();
  const location = useLocation();
  const [accessible, setAccessible] = useState(false);

  useEffect(() => {
    policy.isModuleAccessible(moduleName).then((ok) => {
      setAccessible(ok);
      void policy.logAccessAttempt(moduleName, ok ? 'granted' : 'denied', 'route');
      if (!ok) sessionStorage.setItem('lifehq.lock.returnTo', location.pathname || '/');
    });
  }, [moduleName, policy, location.pathname]);

  if (!accessible) {
    return (
      <Navigate
        to='/lock'
        state={{
          from: location.pathname,
          module: moduleName,
          reason: 'module_locked',
          returnable: true
        }}
        replace
      />
    );
  }

  if (policy.getPolicy().discreetMode) {
    return <div data-testid='redacted-view'>Sensitive content hidden in discreet mode.</div>;
  }

  return <>{children}</>;
}
