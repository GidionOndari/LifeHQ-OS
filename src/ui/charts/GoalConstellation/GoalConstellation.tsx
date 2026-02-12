import { useState } from 'react';

type GoalNode = { id:string; name:string; progress:number; priority:number; constellation:string };
export function GoalConstellation({ goals, onSelect }: { goals: GoalNode[]; onSelect: (g: GoalNode) => void }) {
  const [scale, setScale] = useState(1);
  return <section className='panel'><h3>Constellation Map</h3><button onClick={()=>setScale((s)=>Math.min(2,s+0.1))}>Zoom In</button><button onClick={()=>setScale((s)=>Math.max(0.5,s-0.1))}>Zoom Out</button>
  <svg viewBox='0 0 600 260' width='100%' style={{transform:`scale(${scale})`, transformOrigin:'top left'}}>{goals.map((g,i)=><g key={g.id} onClick={()=>onSelect(g)}><circle cx={80+i*180} cy={120} r={8+g.progress/10} fill='#C3B1E1'/><text x={60+i*180} y={170}>{g.name}</text></g>)}</svg></section>;
}
