'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, History, LayoutGrid, Search } from 'lucide-react';
import { useAppData } from './AppData';
import { Logo, StatusDot } from './ui';
import { CLOUD } from '@/lib/api';
import type { RunSummary } from '@/lib/types';

function systemScore(runs: RunSummary[] | null, id: string) {
  const latest = runs?.find((r) => r.system === id && r.status === 'done');
  if (!latest) return { label: '—', status: 'none' as const };
  const held = latest.rules.filter((r) => r.status === 'passed').length;
  return { label: `${held}/${latest.rules.length}`, status: held === latest.rules.length ? ('passed' as const) : ('failed' as const) };
}

export function Sidebar({ onSearch }: { onSearch: () => void }) {
  const pathname = usePathname();
  const { systems, runs, health, apiDown } = useAppData();

  const nav = [
    { href: '/lab/bank', label: 'Lab', icon: LayoutGrid, active: pathname.startsWith('/lab') },
    { href: '/runs', label: 'Runs & reports', icon: History, active: pathname.startsWith('/runs') },
    { href: '/learn', label: 'Learn', icon: BookOpen, active: pathname.startsWith('/learn') },
  ];

  return (
    <aside className="flex w-full flex-col gap-6 border-line bg-[#0e0f12]/80 px-3.5 py-[18px] backdrop-blur md:sticky md:top-0 md:h-dvh md:w-[248px] md:shrink-0 md:border-r">
      <Link href="/" className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
        <Logo />
        <span className="flex flex-col leading-tight">
          <span className="text-[14px] font-semibold">Invariant</span>
          <span className="text-[12px] text-muted">STQA · Property lab</span>
        </span>
      </Link>

      <button type="button" onClick={onSearch} className="flex h-[38px] items-center gap-2.5 rounded-[9px] border border-line bg-white/[0.04] px-2.5 text-[13px] text-muted transition-colors hover:border-line-strong hover:text-fg-2">
        <Search size={15} strokeWidth={1.6} />
        Search
        <span className="kbd ml-auto">Ctrl K</span>
      </button>

      <nav className="flex gap-0.5 md:flex-col" aria-label="Main">
        {nav.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            className={`flex h-[34px] items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors ${active ? 'bg-white/[0.06] text-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]' : 'text-[#9ea1aa] hover:bg-white/[0.03] hover:text-fg'}`}
          >
            <Icon size={16} strokeWidth={1.6} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="hidden flex-col gap-0.5 md:flex">
        <div className="px-2.5 pb-2 text-[11px] font-medium tracking-wide text-muted">Systems under test</div>
        {(systems ?? Array.from({ length: 5 }, (_, i) => ({ id: `s${i}`, name: '' }))).map((s) => {
          const score = systemScore(runs, s.id);
          const active = pathname === `/lab/${s.id}`;
          return s.name ? (
            <Link
              key={s.id}
              href={`/lab/${s.id}`}
              className={`flex h-[34px] items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors ${active ? 'bg-accent/12 text-fg ring-1 ring-inset ring-accent/25' : 'text-[#9ea1aa] hover:bg-white/[0.03] hover:text-fg'}`}
            >
              <StatusDot status={score.status} />
              <span className="flex-1 truncate">{s.name}</span>
              <span className="num font-mono text-[11px] text-muted">{score.label}</span>
            </Link>
          ) : (
            <div key={s.id} className="shimmer mx-2.5 my-1.5 h-[22px] rounded-md" />
          );
        })}
      </div>

      <div className="mt-auto hidden flex-col gap-2.5 rounded-xl border border-line bg-white/[0.03] p-3.5 md:flex">
        {CLOUD ? (<>
          <div className="flex justify-between text-[12px]">
            <span className="text-muted">Engine</span>
            {apiDown ? <span className="text-danger-text">● API offline</span> : <span className="text-ok">● Online</span>}
          </div>
          <div className="font-mono text-[11px] leading-relaxed text-muted">
            fast-check · in this site
            <br />
            hypothesis → run locally
          </div>
        </>) : (<>
        <div className="flex justify-between text-[12px]">
          <span className="text-muted">Hypothesis worker</span>
          {apiDown ? <span className="text-danger-text">● API offline</span>
            : health?.python.ok ? <span className="text-ok">● Ready</span>
              : health ? <span className="text-warn">● No Python</span>
                : <span className="text-muted">● …</span>}
        </div>
        <div className="font-mono text-[11px] leading-relaxed text-muted">
          {health?.python.version ? `hypothesis ${health.python.version}` : 'hypothesis —'}
          <br />
          express → localhost:4000
        </div>
        </>)}
      </div>
    </aside>
  );
}
