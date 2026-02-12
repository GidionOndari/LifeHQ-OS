import { createContext, useContext, useMemo, useState } from 'react';

type HelpContextValue = {
  open: boolean;
  page: string;
  setPage: (page: string) => void;
  toggle: () => void;
  glossary: Record<string, string>;
};

const HelpContext = createContext<HelpContextValue | null>(null);

export function HelpProvider({ children }: { children: JSX.Element }): JSX.Element {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState('hq');
  const value = useMemo<HelpContextValue>(() => ({
    open,
    page,
    setPage,
    toggle: () => setOpen((v) => !v),
    glossary: {
      streak: 'Consecutive days with a completion under your cutoff rules.',
      'freeze token': 'Protects streak continuity during difficult days.',
      'walk-forward': 'Projected progress based on recent trend velocity.'
    }
  }), [open, page]);
  return <HelpContext.Provider value={value}>{children}</HelpContext.Provider>;
}

export function useHelp(): HelpContextValue {
  const ctx = useContext(HelpContext);
  if (!ctx) throw new Error('useHelp needs HelpProvider context');
  return ctx;
}
