import { useEffect, useState } from 'react';

type Consent = { usage: boolean; crash: boolean; sync: boolean; updatedAt: number };

export function PrivacyConsent(): JSX.Element {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('lifehq-consent');
    if (stored) {
      setConsent(JSON.parse(stored) as Consent);
      setOpen(false);
    }
  }, []);

  const save = (next: Consent): void => {
    localStorage.setItem('lifehq-consent', JSON.stringify(next));
    const audit = JSON.parse(localStorage.getItem('lifehq-consent-audit') ?? '[]') as Consent[];
    localStorage.setItem('lifehq-consent-audit', JSON.stringify([...audit, next]));
    setConsent(next);
    setOpen(false);
  };

  if (!open) return <button onClick={() => setOpen(true)}>Review Privacy Consent</button>;

  return (
    <aside className='panel'>
      <h3>Privacy Choices</h3>
      <p>Your data stays local unless you explicitly enable sync.</p>
      <button onClick={() => save({ usage: false, crash: false, sync: false, updatedAt: Date.now() })}>Reject All</button>
      <button onClick={() => save({ usage: false, crash: true, sync: false, updatedAt: Date.now() })}>Accept Essential Only</button>
      <button onClick={() => save({ usage: true, crash: true, sync: true, updatedAt: Date.now() })}>Accept Selected</button>
      {consent ? <small>Last updated: {new Date(consent.updatedAt).toLocaleString()}</small> : null}
    </aside>
  );
}
