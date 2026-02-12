import { useEffect, useState } from 'react';

export function UrgeSurfingTimer({ onComplete }: { onComplete: () => void }) {
  const [seconds, setSeconds] = useState(600);
  const [running, setRunning] = useState(false);
  useEffect(() => { if (!running || seconds <= 0) return; const t = setInterval(() => setSeconds((s) => s - 1), 1000); return () => clearInterval(t); }, [running, seconds]);
  useEffect(() => { if (seconds === 0) onComplete(); }, [seconds, onComplete]);
  const breath = ['Inhale','Hold','Exhale'][Math.floor((600-seconds)/4)%3];
  return <section className='panel'><h3>Urge Surfing Timer</h3><div className='kpi'>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</div><p>{breath} 4s</p><button onClick={()=>setRunning(true)}>Start</button><button onClick={()=>setRunning(false)}>Pause</button><button onClick={()=>{ setSeconds(600); setRunning(false); }}>Reset</button><button onClick={()=>window.location.href='tel:988'}>SOS Call</button><button onClick={()=>window.location.href='sms:988'}>SOS Text</button></section>;
}
