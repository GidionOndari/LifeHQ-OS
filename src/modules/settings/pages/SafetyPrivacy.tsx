import { useState } from 'react';

export function SafetyPrivacy(): JSX.Element {
  const [discreet, setDiscreet] = useState(false);
  const [neutralName, setNeutralName] = useState('Tracker');
  const [autoLock, setAutoLock] = useState(5);

  return (
    <section className='panel'>
      <h2>Safety & Privacy</h2>
      <label><input type='checkbox' checked={discreet} onChange={(e) => setDiscreet(e.target.checked)} /> Enable discreet mode</label>
      <label>Neutral app name <input value={neutralName} onChange={(e) => setNeutralName(e.target.value)} /></label>
      <label>Auto-lock minutes <select value={autoLock} onChange={(e) => setAutoLock(Number(e.target.value))}><option value={1}>1</option><option value={2}>2</option><option value={5}>5</option><option value={15}>15</option><option value={30}>30</option></select></label>
      <button onClick={() => localStorage.setItem('lifehq-mask-amounts', String(discreet))}>Hide financial amounts</button>
      <button onClick={() => localStorage.setItem('lifehq-mask-habits', String(discreet))}>Hide habit names</button>
      <button onClick={() => localStorage.setItem('lifehq-lock-finance', 'true')}>Require auth for finance</button>
      <button onClick={() => localStorage.setItem('lifehq-lock-wellness', 'true')}>Require auth for wellness</button>
      <button onClick={() => localStorage.setItem('lifehq-redact-notifications', 'true')}>Redact notifications</button>
      <p>Configured as: {neutralName}, discreet mode {discreet ? 'on' : 'off'}, auto-lock {autoLock} min.</p>
    </section>
  );
}
