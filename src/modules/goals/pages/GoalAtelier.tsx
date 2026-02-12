import { GoalConstellation } from '../../../ui/charts/GoalConstellation/GoalConstellation';

export function GoalAtelier({ onAction }: { onAction: (m: string) => void }) { return <div><h2>Goal Atelier</h2><GoalConstellation goals={[{id:'1',name:'Gain strength',progress:40,priority:8,constellation:'Temple'},{id:'2',name:'Emergency fund',progress:60,priority:9,constellation:'Vault'}]} onSelect={(g)=>onAction(`Goal opened: ${g.name}`)} /><button onClick={()=>onAction('ETA recalculated')}>Recalculate ETA</button></div>; }
