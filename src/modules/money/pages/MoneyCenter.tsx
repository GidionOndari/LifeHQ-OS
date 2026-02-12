import { useState } from 'react';
import { EditableTable } from '../../../ui/design-system/components/EditableTable/EditableTable';
import { SpendingSunburst } from '../../../ui/charts/SpendingSunburst/SpendingSunburst';

export function MoneyCenter({ onAction }: { onAction: (m: string) => void }) {
  const [incomeRows, setIncomeRows] = useState([{ id: crypto.randomUUID(), date:'2026-02-01', source:'Salary', amount:'3200', status:'received' }]);
  const [expenseRows, setExpenseRows] = useState([{ id: crypto.randomUUID(), date:'2026-02-02', category:'Groceries', amount:'145', description:'Weekly groceries' }]);
  return <div><h2>Money Center</h2><SpendingSunburst data={[{name:'needs',value:65},{name:'wants',value:25},{name:'saving',value:10}]}/>
  <EditableTable title='Income' columns={['date','source','amount','status']} rows={incomeRows} onChange={setIncomeRows}/>
  <EditableTable title='Expenses' columns={['date','category','amount','description']} rows={expenseRows} onChange={setExpenseRows}/>
  <button onClick={()=>onAction('Financial narrative regenerated')}>Generate Narrative</button></div>;
}
