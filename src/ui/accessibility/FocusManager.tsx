import { useEffect } from 'react';
export function FocusManager({ selector }: { selector: string }) { useEffect(()=>{ const el=document.querySelector<HTMLElement>(selector); el?.focus(); },[selector]); return null; }
