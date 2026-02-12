export function HabitGarden({ points }: { points: number[] }) { return <div aria-label='Habit garden'>{points.map((p,i)=><span key={i} style={{fontSize:`${12+p*2}px`}}>🌱</span>)}</div>; }
