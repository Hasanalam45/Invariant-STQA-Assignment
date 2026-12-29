'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AppDataProvider } from './AppData';
import { Background } from './Background';
import { CommandPalette } from './CommandPalette';
import { Sidebar } from './Sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <AppDataProvider>
      <Background />
      <div className="flex min-h-dvh flex-col md:flex-row">
        <Sidebar onSearch={() => setPaletteOpen(true)} />
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </AppDataProvider>
  );
}
