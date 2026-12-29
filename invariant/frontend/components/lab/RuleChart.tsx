'use client';

import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { useId } from 'react';
import { AnimatedNumber, Pill } from '../ui';
import type { Run, RuleDef, RuleState } from '@/lib/types';

const W = 800;
const H = 260;
const TOP = 18;
const BOTTOM = 228; // baseline for size 0

/** Hero card: every input Hypothesis generated for one rule, plotted by size. */
export function RuleChart({ run, rule, def, onRun }: { run: Run | null; rule: RuleState | null; def: RuleDef | undefined; onRun: () => void }) {
  const gid = useId().replace(/:/g, '');
  const samples = rule?.samples ?? [];
  // A rule stops generating once it fails, so fit the x-axis to what really ran.
  const lastN = samples.at(-1)?.n ?? 0;
  const target = rule?.status === 'running' && !rule.firstFailure
    ? Math.max(run?.examples ?? 200, lastN, 2)
    : Math.max(Math.ceil(lastN * (rule?.firstFailure ? 1.25 : 1)), 10);
  const maxSize = Math.max(4, ...samples.map((s) => s.size));
  const x = (n: number) => ((n - 1) / (target - 1)) * W;
  const y = (size: number) => BOTTOM - (size / maxSize) * (BOTTOM - TOP);

  const line = samples.map((s, i) => `${i ? 'L' : 'M'}${x(s.n).toFixed(1)} ${y(s.size).toFixed(1)}`).join('');
  const area = samples.length ? `${line}L${x(samples.at(-1)!.n).toFixed(1)} ${H}L${x(samples[0].n).toFixed(1)} ${H}Z` : '';
  const fail = rule?.firstFailure;
  const head = samples.at(-1);
  const latest = rule?.last ?? run?.recent.filter((r) => r.rule === rule?.id).at(-1);

  const pill = !rule || rule.status === 'pending' ? <Pill tone="muted">Not run yet</Pill>
    : rule.status === 'running' ? <Pill tone="accent">{rule.firstFailure ? 'Shrinking…' : 'Generating…'}</Pill>
      : rule.status === 'failed' ? <Pill tone="danger">Falsified · #{String(fail?.n ?? 0).padStart(4, '0')}</Pill>
        : <Pill tone="ok">Held · {rule.passed}/{rule.examples}</Pill>;

  return (
    <section className="card flex min-h-[380px] flex-col gap-1.5 overflow-hidden p-5 md:p-6 lg:col-span-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <motion.h1
              key={def?.id ?? 'none'}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="text-[20px] font-semibold tracking-[-0.3px]"
            >
              {def?.title ?? 'Loading…'}
            </motion.h1>
            {pill}
          </div>
          <p className="mt-1.5 text-[13px] text-muted">{def?.text} <span className="text-[#6e717a]">Each point is one generated input, plotted by size.</span></p>
        </div>
        <div className="text-right">
          <div className="text-[30px] font-semibold leading-none tracking-[-1px]"><AnimatedNumber value={run?.totalExamples ?? 0} /></div>
          <div className="mt-1 text-[12px] text-muted">inputs generated</div>
        </div>
      </div>

      <div className="relative mt-1 min-h-[220px] flex-1">
        {!run && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center">
            <div className="shimmer absolute inset-x-0 top-1/2 h-px" />
            <p className="relative max-w-[360px] text-[14px] text-fg-2">Generate hundreds of random inputs and watch which rules survive.</p>
            <button type="button" onClick={onRun} className="btn-primary relative">Run suite <span className="kbd border-white/20 text-white/80">R</span></button>
          </div>
        )}

        {run && (
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id={`area${gid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#7c68ff" stopOpacity="0.32" />
                <stop offset="1" stopColor="#7c68ff" stopOpacity="0" />
              </linearGradient>
              <filter id={`glow${gid}`} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
            </defs>
            <path d={`M0 ${TOP + (BOTTOM - TOP) / 3}H${W}M0 ${TOP + ((BOTTOM - TOP) * 2) / 3}H${W}M0 ${BOTTOM}H${W}`} stroke="rgb(255 255 255 / 0.05)" vectorEffect="non-scaling-stroke" />
            {area && <path d={area} fill={`url(#area${gid})`} />}
            {line && <path d={line} stroke="#7c68ff" strokeWidth="6" opacity="0.35" filter={`url(#glow${gid})`} fill="none" vectorEffect="non-scaling-stroke" />}
            {line && <path d={line} stroke="#a99cff" strokeWidth="1.8" fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
            {fail && <path d={`M${x(fail.n)} 0V${H}`} stroke="#ff5c5c" strokeOpacity="0.4" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />}
          </svg>
        )}

        {run && head && rule?.status === 'running' && !fail && (
          <span className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-hi shadow-[0_0_14px_#a99cff]"
            style={{ left: `${(x(head.n) / W) * 100}%`, top: `${(y(head.size) / H) * 100}%` }} />
        )}

        {fail && (
          <>
            <span className="pulse-ring absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-danger"
              style={{ left: `${(x(fail.n) / W) * 100}%`, top: `${(y(fail.size) / H) * 100}%` }} />
            <span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-danger shadow-[0_0_18px_#ff5c5c]"
              style={{ left: `${(x(fail.n) / W) * 100}%`, top: `${(y(fail.size) / H) * 100}%` }} />
            <motion.div
              key={`${run?.id}${rule?.id}`}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="glass absolute z-10 flex w-[260px] flex-col gap-1 rounded-xl px-3.5 py-3"
              style={x(fail.n) > W * 0.62
                ? { right: `${100 - (x(fail.n) / W) * 100 + 2}%`, top: `${Math.min(62, (y(fail.size) / H) * 100 + 4)}%` }
                : { left: `${(x(fail.n) / W) * 100 + 2}%`, top: `${Math.min(62, (y(fail.size) / H) * 100 + 4)}%` }}
            >
              <div className="flex justify-between font-mono text-[11px] text-muted">
                <span>input #{String(fail.n).padStart(4, '0')}</span>
                <span className="text-danger-text">falsified</span>
              </div>
              <div className="line-clamp-2 font-mono text-[12px] text-fg-2">{fail.input}</div>
              <div className="text-[13px] font-medium text-fg">{fail.message?.split('\n')[0]}</div>
            </motion.div>
          </>
        )}
      </div>

      <div className="flex justify-between font-mono text-[11px] text-muted">
        {[1, 0.25, 0.5, 0.75, 1].map((f, i) => <span key={i}>#{String(i === 0 ? 1 : Math.round(target * f)).padStart(4, '0')}</span>)}
      </div>

      <div className="mt-2 flex h-9 items-center gap-3 rounded-lg border border-line bg-sunken/70 px-3 font-mono text-[12px]">
        <span className="shrink-0 text-muted">latest</span>
        {latest ? (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={latest.n + latest.input} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
              className="flex min-w-0 flex-1 items-center gap-3">
              <span className="num shrink-0 text-faint">#{String(latest.n).padStart(4, '0')}</span>
              <span className="truncate text-fg-2">{latest.input}</span>
              {latest.ok ? <Check size={14} className="ml-auto shrink-0 text-ok" aria-label="passed" /> : <X size={14} className="ml-auto shrink-0 text-danger" aria-label="failed" />}
            </motion.span>
          </AnimatePresence>
        ) : <span className="text-faint">waiting for the first input…</span>}
      </div>
    </section>
  );
}
