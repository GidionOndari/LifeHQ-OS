import { useMemo, useState } from 'react';

type Row = Record<string, string | number> & { id: string };

type Props = { columns: string[]; rows: Row[]; onChange: (rows: Row[]) => void; title: string };

export function EditableTable({ columns, rows, onChange, title }: Props) {
  const [sort, setSort] = useState<{key:string;dir:1|-1}>({ key: columns[0], dir: 1 });
  const [filter, setFilter] = useState<Record<string,string>>({});
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const visible = useMemo(() => rows
    .filter((r) => columns.every((c) => String(r[c] ?? '').toLowerCase().includes((filter[c] ?? '').toLowerCase())))
    .sort((a,b) => String(a[sort.key]).localeCompare(String(b[sort.key])) * sort.dir), [rows, sort, filter, columns]);

  const paged = visible.slice((page - 1) * pageSize, page * pageSize);
  const updateCell = (id: string, col: string, value: string) => onChange(rows.map((r) => r.id === id ? { ...r, [col]: value } : r));
  const addRow = () => onChange([...rows, { id: crypto.randomUUID(), ...Object.fromEntries(columns.map((c) => [c, ''])) }]);
  const delRow = (id: string) => { if (confirm('Delete row?')) onChange(rows.filter((r) => r.id !== id)); };
  const exportCsv = () => {
    const csv = [columns.join(','), ...rows.map((r) => columns.map((c) => JSON.stringify(r[c] ?? '')).join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${title}.csv`; a.click();
  };

  return <section className='panel' aria-label={`${title} editable table`}><h3>{title}</h3>
    <div>{columns.map((c)=><input key={c} aria-label={`filter-${c}`} placeholder={`Filter ${c}`} value={filter[c] ?? ''} onChange={(e)=>setFilter({ ...filter, [c]: e.target.value })}/>)}</div>
    <button onClick={addRow}>+ Add Row</button><button onClick={exportCsv}>Export CSV</button>
    <table role='grid'><thead><tr>{columns.map((c)=><th key={c}><button onClick={()=>setSort({ key:c, dir: sort.key===c ? (sort.dir===1?-1:1):1 })}>{c}</button></th>)}<th>Action</th></tr></thead>
      <tbody>{paged.map((r)=><tr key={r.id}>{columns.map((c)=><td key={c}><input aria-label={`${c}-${r.id}`} value={String(r[c] ?? '')} onChange={(e)=>updateCell(r.id,c,e.target.value)} onKeyDown={(e)=>{ if(e.key==='Escape') (e.target as HTMLInputElement).blur(); }} /></td>)}<td><button onClick={()=>delRow(r.id)}>Delete</button></td></tr>)}</tbody>
    </table>
    <div><button onClick={()=>setPage(Math.max(1,page-1))}>Prev</button><span>{page}</span><button onClick={()=>setPage(page+1)} disabled={page*pageSize>=visible.length}>Next</button></div>
  </section>;
}
