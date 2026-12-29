'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import type { RunSummary, SystemDef } from '@/lib/types';

interface AppData {
  systems: SystemDef[] | null;
  runs: RunSummary[] | null;
  health: Awaited<ReturnType<typeof api.health>> | null;
  apiDown: boolean;
  refreshRuns: () => Promise<void>;
}

const Ctx = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [systems, setSystems] = useState<SystemDef[] | null>(null);
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [health, setHealth] = useState<AppData['health']>(null);
  const [apiDown, setApiDown] = useState(false);

  const refreshRuns = useCallback(async () => {
    try { setRuns(await api.runs()); } catch { /* shown via apiDown */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [s, r, h] = await Promise.all([api.systems(), api.runs(), api.health()]);
        if (cancelled) return;
        setSystems(s); setRuns(r); setHealth(h); setApiDown(false);
      } catch {
        if (!cancelled) { setApiDown(true); setTimeout(load, 3000); }
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  return <Ctx.Provider value={{ systems, runs, health, apiDown, refreshRuns }}>{children}</Ctx.Provider>;
}

export function useAppData() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
