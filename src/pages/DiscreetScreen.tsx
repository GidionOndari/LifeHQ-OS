import { useRef } from 'react';

export function DiscreetScreen(): JSX.Element {
  const taps = useRef(0);
  const lastTap = useRef(0);

  const onTap = (): void => {
    const now = Date.now();
    if (now - lastTap.current < 350) taps.current += 1;
    else taps.current = 1;
    lastTap.current = now;
    if (taps.current >= 2) {
      const returnPath = sessionStorage.getItem('lifehq-return-path') ?? '#/';
      window.location.hash = returnPath;
      taps.current = 0;
    }
  };

  return (
    <section className='panel' onClick={onTap}>
      <h1>Calculator</h1>
      <input aria-label='calc-display' value='0' readOnly />
      <div className='grid'>{['7','8','9','4','5','6','1','2','3','0','.','='].map((k) => <button key={k}>{k}</button>)}</div>
    </section>
  );
}
