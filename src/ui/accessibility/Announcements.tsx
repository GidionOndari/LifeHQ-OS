import { useState } from 'react';
export function useAnnounce(){ const [message,setMessage]=useState(''); return { message, announce:setMessage }; }
export function Announcements({ message }: { message: string }) { return <div aria-live='polite' aria-atomic='true' style={{position:'fixed',left:'-9999px'}}>{message}</div>; }
