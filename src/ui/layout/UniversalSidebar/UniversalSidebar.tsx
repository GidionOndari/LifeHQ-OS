import type { View } from '../../../App';
const views: Array<{k:View;label:string}> = [
  {k:'hq',label:'HQ'},{k:'money',label:'Money'},{k:'budget',label:'Budget'},{k:'rhythm',label:'Rhythm'},{k:'habits',label:'Habits'},
  {k:'goals',label:'Goals'},{k:'vault',label:'Vault'},{k:'wellness',label:'Wellness'},{k:'reports',label:'Reports'},{k:'settings',label:'Studio'}
];
export function UniversalSidebar({ current, onNavigate }: { current: View; onNavigate: (v: View) => void }) {
  return <nav className='panel' aria-label='Primary navigation'>{views.map((v)=><button key={v.k} onClick={()=>onNavigate(v.k)} aria-current={current===v.k}>{v.label}</button>)}</nav>;
}
