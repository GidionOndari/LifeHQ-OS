import { useState } from 'react';

type Props = { onSave: (message: string) => void };

export function QuickAddBar({ onSave }: Props) {
  const [input, setInput] = useState('');
  const parse = (v: string) => (/spent|bought/.test(v.toLowerCase()) ? 'expense' : /earned|income|salary/.test(v.toLowerCase()) ? 'income' : /mood|feel/.test(v.toLowerCase()) ? 'mood' : 'win');
  return <aside className='panel'><h3>Quick Add</h3><input aria-label='quick-add' value={input} onChange={(e)=>setInput(e.target.value)} placeholder='Spent $20 on groceries' /><button onClick={()=>{ const intent=parse(input); onSave(`QuickAdd saved: ${intent}`); setInput(''); }}>Save Entry</button></aside>;
}
