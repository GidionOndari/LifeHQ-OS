import { useState } from 'react';

export function IdeaVault({ onAction }: { onAction: (m: string) => void }) { const [ideas,setIdeas]=useState(['Build course outline']); return <div className='grid'><section className='panel'><h2>Idea Grid</h2><ul>{ideas.map((i)=><li key={i}>{i}</li>)}</ul><button onClick={()=>{setIdeas([...ideas,`Idea ${ideas.length+1}`]);onAction('Idea captured')}}>Capture Idea</button></section><section className='panel'><h2>Weekly Review Temple</h2><button onClick={()=>onAction('Weekly review saved')}>Complete review</button></section></div>; }
