import { useEffect, useState } from 'react';
import { UniversalSidebar } from './ui/layout/UniversalSidebar/UniversalSidebar';
import { HQDashboard } from './modules/hq/pages/HQDashboard';
import { MoneyCenter } from './modules/money/pages/MoneyCenter';
import { HabitEcosystem } from './modules/habits/pages/HabitEcosystem';
import { BudgetStudio } from './modules/budget/pages/BudgetStudio';
import { RhythmStudio } from './modules/rhythm/pages/RhythmStudio';
import { GoalAtelier } from './modules/goals/pages/GoalAtelier';
import { IdeaVault } from './modules/vault/pages/IdeaVault';
import { WellnessSanctuary } from './modules/wellness/pages/WellnessSanctuary';
import { ReportsStudio } from './modules/reports/pages/ReportsStudio';
import { Studio } from './modules/settings/pages/Studio';
import { SkipLinks } from './ui/accessibility/SkipLinks';
import { Announcements, useAnnounce } from './ui/accessibility/Announcements';
import { QuickAddBar } from './ui/design-system/components/QuickAddBar/QuickAddBar';
import { SafetyGuard } from './core/guards/SafetyGuard';
import { SafetyPolicyService } from './core/services/SafetyPolicyService';
import './styles.css';
import './styles/global.css';

export type View = 'hq'|'money'|'budget'|'rhythm'|'habits'|'goals'|'vault'|'wellness'|'reports'|'settings';

export function App() {
  const [view, setView] = useState<View>('hq');
  const { message, announce } = useAnnounce();
  useEffect(() => {
    const initializeSafety = async () => {
      const policy = SafetyPolicyService.getInstance();
      await policy.loadPolicy();
      await policy.enforcePolicy();
      policy.startAuditLogging();
    };
    void initializeSafety();
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        document.body.classList.add('app-hidden');
        sessionStorage.setItem('lifehq-lock-timestamp', Date.now().toString());
      } else {
        document.body.classList.remove('app-hidden');
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const pages: Record<View, JSX.Element> = {
    hq:<HQDashboard onAction={announce}/>, money:<SafetyGuard moduleName='financial'><MoneyCenter onAction={announce}/></SafetyGuard>, budget:<BudgetStudio onAction={announce}/>,
    rhythm:<RhythmStudio onAction={announce}/>, habits:<HabitEcosystem onAction={announce}/>, goals:<GoalAtelier onAction={announce}/>,
    vault:<SafetyGuard moduleName='ideas'><IdeaVault onAction={announce}/></SafetyGuard>, wellness:<SafetyGuard moduleName='wellness'><WellnessSanctuary onAction={announce}/></SafetyGuard>, reports:<ReportsStudio onAction={announce}/>,
    settings:<Studio onAction={announce}/>
  };
  return <div><SkipLinks/><header><h1>LifeHQ</h1></header><div className='app'><UniversalSidebar current={view} onNavigate={setView}/><main id='main-content'>{pages[view]}</main></div><QuickAddBar onSave={announce}/><Announcements message={message}/></div>;
}
