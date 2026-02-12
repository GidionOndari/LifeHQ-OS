import { useState } from 'react';

const steps = ['welcome','theme','discreet','tour','habit','encryption','backup','done'] as const;

export function OnboardingFlow(): JSX.Element {
  const [idx, setIdx] = useState(0);
  const step = steps[idx];
  return (
    <section className='panel'>
      <h2>Onboarding</h2>
      <p>Step {idx + 1} of {steps.length}: {step}</p>
      {step === 'welcome' && <p>Your data belongs to you. Local-first and private by default.</p>}
      {step === 'theme' && <select><option>light</option><option>dark</option><option>sepia</option></select>}
      {step === 'discreet' && <label><input type='checkbox' /> Enable discreet mode</label>}
      {step === 'tour' && <p>HQ, Money, Habits, Wellness quick tour.</p>}
      {step === 'habit' && <button>Add first habit</button>}
      {step === 'encryption' && <button>Enable encryption</button>}
      {step === 'backup' && <button>Set weekly backups</button>}
      {step === 'done' && <p>🎉 Ready. Welcome to LifeHQ.</p>}
      <button onClick={() => setIdx((v) => Math.max(0, v - 1))}>Back</button>
      <button onClick={() => setIdx((v) => Math.min(steps.length - 1, v + 1))}>Next</button>
    </section>
  );
}
