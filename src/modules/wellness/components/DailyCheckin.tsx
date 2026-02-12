export function DailyCheckin({ onSelect }: { onSelect: (status: string) => void }) {
  return <div className='panel'><h3>How are we today?</h3><button onClick={()=>onSelect('resisted')}>🌱 Resisted</button><button onClick={()=>onSelect('slipped')}>🌊 Slipped</button><button onClick={()=>onSelect('no-trigger')}>🍃 No trigger</button><button onClick={()=>onSelect('partial')}>⚡ Partial</button></div>;
}
