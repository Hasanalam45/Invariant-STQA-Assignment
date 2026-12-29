'use client';

import { AnimatePresence, motion } from 'motion/react';
import { CircleCheck, Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { Run, RuleState, Step } from '@/lib/types';

/** Pick up to `max` steps that show the shrink getting smaller. */
export function milestones(steps: Step[], max = 5): (Step & { index: number })[] {
  if (!steps.length) return [];
  const all = steps.map((s, index) => ({ ...s, index }));
  const out = [all[0]];
  for (const s of all.slice(1)) if (s.size < out[out.length - 1].size) out.push(s);
  const last = all[all.length - 1];
  if (out[out.length - 1] !== last) {
    // Same size as the previous milestone: show the final input instead of both.
    if (out.length > 1 && out[out.length - 1].size === last.size) out[out.length - 1] = last;
    else out.push(last);
  }
  if (out.length <= max) return out;
  const middle = out.slice(1, -1);
  const pick = Array.from({ length: max - 2 }, (_, i) => middle[Math.round((i * (middle.length - 1)) / (max - 3 || 1))]);
  return [out[0], ...pick, out[out.length - 1]];
}

export function ShrinkCard({ run, rule }: { run: Run | null; rule: RuleState | null }) {
  const steps = rule?.shrinkSteps ?? [];
  const rows = milestones(steps);
  const first = steps[0]?.size || 1;
  const minimal = rule?.minimal;

  return (
    <section className="card flex min-h-[380px] flex-col gap-4 p-5 lg:col-span-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">Shrinking</h2>
        {steps.length > 0 && (
          <span className="num font-mono text-[11px] text-muted">
            {steps.length - 1} steps{rule?.shrinkAttempts ? ` · ${rule.shrinkAttempts}+ tries` : ''}
          </span>
        )}
      </div>

      {!rule?.firstFailure ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          {rule?.status === 'passed' ? (
            <>
              <CircleCheck size={34} strokeWidth={1.4} className="text-ok" />
              <p className="max-w-[240px] text-[14px] text-fg-2">No counterexample. This rule held for all <span className="num">{rule.examples}</span> inputs.</p>
            </>
          ) : run?.status === 'running' ? (
            <>
              <Loader2 size={26} className="spin text-accent-hi" />
              <p className="max-w-[240px] text-[14px] text-muted">Watching for an input that breaks the rule…</p>
            </>
          ) : (
            <p className="max-w-[260px] text-[14px] text-muted">When an input breaks a rule, Hypothesis shrinks it to the smallest input that still fails. It shows up here.</p>
          )}
        </div>
      ) : (
        <>
          <ol className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {rows.map((s, i) => (
                <motion.li key={s.index} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-fg-2">{i === 0 ? 'Original failure' : i === rows.length - 1 && rule.status === 'failed' ? 'Smallest failing input' : `After step ${s.index}`}</span>
                    <span className="num font-mono text-muted">size {s.size}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5">
                    <motion.div
                      className={`h-1.5 rounded-full ${i === 0 ? 'bg-danger' : i === rows.length - 1 && rule.status === 'failed' ? 'bg-ok' : 'bg-accent-hi'}`}
                      initial={{ width: 0 }} animate={{ width: `${Math.max(3, (s.size / first) * 100)}%` }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: i * 0.06 }}
                    />
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>

          <div className="mt-auto rounded-xl border border-danger/25 bg-sunken p-3.5">
            <div className="mb-1.5 font-mono text-[11px] text-danger-text">{rule.status === 'failed' ? 'Smallest failing input' : 'Current failing input'}</div>
            <div className="max-h-[92px] overflow-y-auto break-words font-mono text-[12.5px] leading-relaxed text-fg">{minimal?.input}</div>
            {minimal?.message && <div className="mt-1.5 font-mono text-[12px] text-danger-text">→ {minimal.message.split('\n')[0]}</div>}
          </div>
          {run && rule.status === 'failed' && (
            <Link href={`/runs/${run.id}#${rule.id}`} className="-mt-1 text-[13px] font-medium text-accent-text hover:text-fg">See every shrink step →</Link>
          )}
        </>
      )}
    </section>
  );
}
