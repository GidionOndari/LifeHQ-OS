import { useState } from 'react';
import { MoodRiver } from '../../../ui/charts/MoodRiver/MoodRiver';
import { StreakMountain } from '../../../ui/charts/StreakMountain/StreakMountain';

export function HQDashboard({ onAction }: { onAction: (m: string) => void }) {
  const [wins, setWins] = useState<string[]>(['Finished deep work session']);
  return <div className='grid'>
    <section className='panel'><h2>HQ Dashboard</h2><MoodRiver data={[5,6,8,7,6,9,8]}/></section>
    <section className='panel'><h3>Micro Wins</h3><ul>{wins.map((w)=><li key={w}>{w}</li>)}</ul><button onClick={()=>{ setWins([...wins,`Win ${wins.length+1}`]); onAction('Win logged');}}>Add Win</button></section>
    <section className='panel'><h3>Financial Pulse</h3><div className='kpi'>$1,420</div></section>
    <section className='panel'><h3>Streak Wall</h3><StreakMountain values={[2,3,4,6,5,7,8]}/></section>
    <section className='panel'><h3>Eisenhower Matrix</h3><button onClick={()=>onAction('Task moved to urgent-important')}>Move task</button></section>
    <section className='panel'><h3>Rest Alert</h3><button onClick={()=>onAction('Rest day logged')}>Log rest day</button></section>
    <section className='panel'><h3>Addiction Check-in</h3><button onClick={()=>onAction('Check-in opened')}>How are we today?</button></section>
  </div>;
}
