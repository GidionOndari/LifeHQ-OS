import { DailyCheckin } from '../components/DailyCheckin';
import { UrgeSurfingTimer } from '../components/UrgeSurfingTimer';

export function WellnessSanctuary({ onAction }: { onAction: (m: string) => void }) {
  return <div className='grid'><DailyCheckin onSelect={(s)=>onAction(`Check-in ${s}`)}/><UrgeSurfingTimer onComplete={()=>onAction('Urge surfing completed')}/><section className='panel'><h3>Trigger Mapper</h3><button onClick={()=>onAction('Trigger logged')}>Save trigger</button></section><section className='panel'><h3>Celebration Wall</h3><button onClick={()=>onAction('Celebration viewed')}>Grow tree</button></section></div>;
}
