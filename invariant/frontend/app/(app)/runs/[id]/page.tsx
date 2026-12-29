'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { Pill, StatusDot } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDuration, fmtInt } from '@/lib/format';
import { useRun } from '@/lib/useRun';

const ease = [0.16, 1, 0.3, 1] as const;

export default function RunDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { run, error } = useRun(id);
  const [replaying, setReplaying] = useState(false);

  const replay = async () => {
    if (!run) return;
    setReplaying(true);
    const { id: newId } = await api.startRun({ system: run.system, engine: run.engine, examples: run.examples, seed: run.seed, bug: run.bug });
    router.push(`/lab/${run.system}?run=${newId}`);
  };

  if (!run) {
    return <div className="mx-auto w-full max-w-[1100px] px-8 py-10">{error ? <p className="text-danger-text">{error}</p> : <div className="shimmer h-40 rounded-2xl" />}</div>;
  }

  const rules = Object.values(run.rules);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 py-8 md:px-8">
      <Link href="/runs" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg"><ArrowLeft size={14} /> All runs</Link>

      <motion.header className="mt-4 flex flex-wrap items-end justify-between gap-6" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
        <div>
          <div className="label">Run {run.id}</div>
          <h1 className="mt-2 text-[34px] font-semibold tracking-[-1px]">{run.systemName}</h1>
          <p className="mt-1.5 font-mono text-[12.5px] text-muted">
            {run.engine} · {fmtInt(run.examples)} examples per rule · seed {run.seed} · bug {run.bug ? 'on' : 'off'} · {fmtInt(run.totalExamples)} inputs · {fmtDuration(run.durationMs)}
          </p>
        </div>
        <button type="button" onClick={replay} disabled={replaying || run.status === 'running'} className="btn-primary">
          <RotateCcw size={14} /> Replay with seed {run.seed}
        </button>
      </motion.header>

      {run.error && <pre className="mt-6 whitespace-pre-wrap rounded-xl border border-danger/30 bg-danger/[0.07] p-4 font-mono text-[12px] text-fg-2">{run.error}</pre>}

      <div className="mt-8 flex flex-col gap-4">
        {rules.map((r, i) => (
          <motion.section key={r.id} id={r.id} className="card scroll-mt-6 p-5 md:p-6"
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.06, duration: 0.5, ease }}>
            <div className="flex flex-wrap items-center gap-3">
              <StatusDot status={r.status} />
              <h2 className="text-[17px] font-semibold">{r.title}</h2>
              {r.status === 'failed' ? <Pill tone="danger">Falsified at input #{r.firstFailure?.n}</Pill>
                : r.status === 'passed' ? <Pill tone="ok">Held · {r.passed}/{r.examples}</Pill>
                  : <Pill tone="muted">{r.status}</Pill>}
              <span className="ml-auto font-mono text-[12px] text-muted">{r.duration ? `${r.duration}s` : ''}</span>
            </div>

            {r.shrinkSteps.length > 0 && (
              <>
                <p className="mt-4 text-[13px] text-muted">
                  Hypothesis found a failing input of size {r.shrinkSteps[0].size}, then took {r.shrinkSteps.length - 1} shrink steps ({r.shrinkAttempts}+ attempts that no longer failed were thrown away).
                </p>
                <ol className="mt-4 flex max-h-[420px] flex-col gap-1 overflow-y-auto rounded-xl border border-line bg-sunken p-3">
                  {r.shrinkSteps.map((s, k) => {
                    const last = k === r.shrinkSteps.length - 1;
                    return (
                      <motion.li key={k} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(k, 40) * 0.015 }}
                        className={`grid grid-cols-[44px_44px_minmax(0,1fr)] items-baseline gap-3 rounded-md px-2 py-1.5 font-mono text-[12px] ${last ? 'bg-ok/10 text-fg' : k === 0 ? 'bg-danger/10 text-fg-2' : 'text-fg-2'}`}>
                        <span className="text-faint">{k === 0 ? 'found' : `#${k}`}</span>
                        <span className="num text-muted">{s.size}</span>
                        <span className="break-words">{s.input}</span>
                      </motion.li>
                    );
                  })}
                </ol>
              </>
            )}

            {(r.falsifying || r.error) && (
              <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-xl border border-danger/25 bg-sunken p-4 font-mono text-[12px] leading-relaxed text-fg-2">
                {r.error && <span className="text-danger-text">{r.error}{'\n'}</span>}
                {r.falsifying}
              </pre>
            )}
          </motion.section>
        ))}
      </div>
    </div>
  );
}
