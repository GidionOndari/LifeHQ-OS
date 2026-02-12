import { useState } from 'react';
import { HabitGarden } from '../../../ui/charts/HabitGarden/HabitGarden';
import { EditableTable } from '../../../ui/design-system/components/EditableTable/EditableTable';

export function HabitEcosystem({ onAction }: { onAction: (m: string) => void }) {
  const [rows, setRows] = useState([{ id: crypto.randomUUID(), name:'Hydration', domain:'nutrition', status:'main', streak:'14' }]);
  return <div><h2>Habit Ecosystem</h2><HabitGarden points={[8,4,6,9]}/><EditableTable title='Habits' columns={['name','domain','status','streak']} rows={rows} onChange={setRows}/><button onClick={()=>onAction('Habit moved to nursery')}>Move to Nursery</button></div>;
}
