'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { Bug, ChevronRight } from 'lucide-react';
import { useAppData } from '@/components/AppData';
import { Pill, StatusDot } from '@/components/ui';
import { fmtDuration, fmtInt, timeAgo } from '@/lib/format';
import type { RunSummary } from '@/lib/types';

const ease = [0.16, 1, 0.3, 1] as const;

function EngineStats({ name, runs }: { name: string; runs: RunSummary[] }) {
  const withBug = runs.filter((r) => r.bug && r.status === 'done');
  const caught = withBug.filter((r) => r.rules.some((x) => x.status === 'failed')).length;
  const avgMs = runs.length ? runs.reduce((s, r) => s + r.durationMs, 0) / runs.length : 0;
  const inputs = runs.reduce((s, r) => s + r.totalExamples, 0);
  const sizes = runs.flatMap((r) => r.rules.filter((x) => x.minimal).map((x) => x.minimal!.size));
  const avgMin = sizes.length ? (sizes.reduce((a, b) => a + b, 0) / sizes.length).toFixed(1) : '—';
  return (
    <div className="card flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold">{name}</h3>
        <span className="font-mono text-[11px] text-muted">{runs.length} runs</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
        {[
          ['Planted bugs caught', withBug.length ? `${caught}/${withBug.length}` : '—'],
          ['Average run time', fmtDuration(avgMs)],
          ['Inputs generated', fmtInt(inputs)],
          ['Avg. smallest failure', avgMin],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] text-muted">{k}</dt>
            <dd className="num mt-1 text-[24px] font-semibold tracking-[-0.6px]">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function RunsPage() {
  const { runs, refreshRuns } = useAppData();
  useEffect(() => { refreshRuns(); }, [refreshRuns]);

  const byEngine = useMemo(() => ({
    hypothesis: (runs ?? []).filter((r) => r.engine === 'hypothesis'),
    fastcheck: (runs ?? []).filter((r) => r.engine === 'fast-check'),
  }), [runs]);

  return (
    <div className="mx-auto w-full max-w-[1180px] px-5 py-8 md:px-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
        <div className="label">Reports</div>
        <h1 className="mt-2 text-[34px] font-semibold tracking-[-1px]">Runs &amp; engine comparison</h1>
        <p className="mt-2 max-w-[640px] text-[15px] text-muted">Every test run is kept here. The same rules run in Hypothesis (Python, over HTTP) and fast-check (JavaScript, in-process), so the two can be compared on identical bugs.</p>
      </motion.div>

      <motion.div className="mt-8 grid gap-4 md:grid-cols-2" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.55, ease }}>
        <EngineStats name="Hypothesis" runs={byEngine.hypothesis} />
        <EngineStats name="fast-check" runs={byEngine.fastcheck} />
      </motion.div>

      <motion.section className="card mt-6 overflow-hidden" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.55, ease }}>
        <div className="hidden grid-cols-[1.3fr_1fr_0.8fr_1.4fr_0.8fr_0.9fr_20px] gap-4 border-b border-line px-5 py-3 text-[12px] text-muted md:grid">
          <span>System</span><span>Engine</span><span>Inputs</span><span>Result</span><span>Time</span><span>When</span><span />
        </div>
        {runs === null && <div className="shimmer m-5 h-24 rounded-lg" />}
        {runs?.length === 0 && <p className="px-5 py-10 text-center text-[14px] text-muted">No runs yet. Open the <Link href="/lab/bank" className="text-accent-text">lab</Link> and press Run.</p>}
        <ul>
          {runs?.map((r, i) => {
            const failed = r.rules.filter((x) => x.status === 'failed').length;
            return (
              <motion.li key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + Math.min(i, 12) * 0.03 }}>
                <Link href={`/runs/${r.id}`} className="grid grid-cols-2 gap-2 border-b border-white/5 px-5 py-3.5 text-[13px] transition-colors hover:bg-white/[0.03] md:grid-cols-[1.3fr_1fr_0.8fr_1.4fr_0.8fr_0.9fr_20px] md:items-center md:gap-4">
                  <span className="flex items-center gap-2.5 font-medium">
                    <StatusDot status={r.status === 'running' ? 'running' : failed ? 'failed' : 'passed'} />
                    {r.systemName}
                    {r.bug && <Bug size={13} className="text-danger-text" aria-label="bug injected" />}
                  </span>
                  <span className="text-fg-2">{r.engine === 'hypothesis' ? 'Hypothesis' : 'fast-check'}</span>
                  <span className="num font-mono text-[12px] text-muted">{fmtInt(r.totalExamples)}</span>
                  <span>{r.status === 'error' ? <Pill tone="danger">Error</Pill> : r.status === 'running' ? <Pill tone="accent">Running</Pill>
                    : failed ? <Pill tone="danger">{failed} rule{failed > 1 ? 's' : ''} broken</Pill> : <Pill tone="ok">All {r.rules.length} held</Pill>}</span>
                  <span className="num font-mono text-[12px] text-muted">{fmtDuration(r.durationMs)}</span>
                  <span className="text-[12px] text-muted">{timeAgo(r.startedAt)}</span>
                  <ChevronRight size={16} className="hidden text-faint md:block" />
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </motion.section>
    </div>
  );
}
