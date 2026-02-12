import { useEffect, useMemo, useState } from 'react';

type ConflictItem = { id: string; entityType: string; local: Record<string, unknown>; remote: Record<string, unknown> };

export function ConflictResolutionCenter(): JSX.Element {
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [preference, setPreference] = useState<'local' | 'remote' | 'merge'>('merge');
  const grouped = useMemo(() => conflicts.reduce<Record<string, number>>((a, c) => (a[c.entityType] = (a[c.entityType] ?? 0) + 1, a), {}), [conflicts]);

  useEffect(() => {
    const t = window.setInterval(() => {
      const raw = localStorage.getItem('lifehq.sync.conflicts');
      setConflicts(raw ? JSON.parse(raw) : []);
    }, 5000);
    return () => window.clearInterval(t);
  }, []);

  const resolve = (id: string, choice: 'local' | 'remote' | 'merge' | 'manual') => {
    const next = conflicts.filter((c) => c.id !== id);
    setConflicts(next);
    localStorage.setItem('lifehq.sync.conflicts', JSON.stringify(next));
    const audit = JSON.parse(localStorage.getItem('lifehq.sync.resolution.audit') ?? '[]');
    audit.push({ id, choice, at: Date.now() });
    localStorage.setItem('lifehq.sync.resolution.audit', JSON.stringify(audit));
    if (choice !== 'manual') setPreference(choice as 'local' | 'remote' | 'merge');
  };

  return (
    <section className='panel'>
      <h3>Conflict Resolution Center</h3>
      <p>Default preference: {preference}</p>
      <pre>{JSON.stringify(grouped, null, 2)}</pre>
      {conflicts.map((c) => (
        <article key={c.id}>
          <h4>{c.entityType} · {c.id}</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <pre>{JSON.stringify(c.local, null, 2)}</pre>
            <pre>{JSON.stringify(c.remote, null, 2)}</pre>
          </div>
          <button onClick={() => resolve(c.id, 'local')}>Keep local</button>
          <button onClick={() => resolve(c.id, 'remote')}>Accept remote</button>
          <button onClick={() => resolve(c.id, 'merge')}>Merge</button>
          <button onClick={() => resolve(c.id, 'manual')}>Manual edit</button>
        </article>
      ))}
    </section>
  );
}
