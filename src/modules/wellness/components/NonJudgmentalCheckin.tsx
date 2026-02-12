import { useState } from 'react';

const options = [
  { id: 'chose-differently', label: 'Today I chose differently' },
  { id: 'hard-moment', label: 'Today was a hard moment and I am still here' },
  { id: 'peaceful-day', label: 'Today felt peaceful' },
  { id: 'partial-progress', label: 'Today I made partial progress' }
] as const;

export function NonJudgmentalCheckin({ onSave }: { onSave: (value: string) => void }): JSX.Element {
  const [selected, setSelected] = useState<string>('');
  const [compassion, setCompassion] = useState('Every choice is data, not judgment.');
  return (
    <section className='panel'>
      <h3>Check-in</h3>
      <p>Every choice is data, not judgment.</p>
      {options.map((o) => <button key={o.id} onClick={() => setSelected(o.id)}>{o.label}</button>)}
      <label>Self-compassion note<textarea value={compassion} onChange={(e) => setCompassion(e.target.value)} /></label>
      <button onClick={() => onSave(`${selected}|${compassion}`)}>Save check-in</button>
    </section>
  );
}
