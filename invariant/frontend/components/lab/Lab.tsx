'use client';

import { motion } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bug } from 'lucide-react';
import { api, CLOUD } from '@/lib/api';
import { fmtDuration } from '@/lib/format';
import { useRun } from '@/lib/useRun';
import type { Engine } from '@/lib/types';
import { useAppData } from '../AppData';
import { AnimatedNumber, Segmented, Toggle } from '../ui';
import { CodeCard } from './CodeCard';
import { RuleChart } from './RuleChart';
import { RulesCard } from './RulesCard';
import { ShrinkCard } from './ShrinkCard';

interface Settings { engine: Engine; examples: number; bug: boolean }
const DEFAULTS: Settings = { engine: CLOUD ? 'fast-check' : 'hypothesis', examples: 200, bug: true };

const rise = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.06 * i, duration: 0.55, ease: [0.16, 1, 0.3, 1] as const } }),
};

export function Lab({ systemId }: { systemId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { systems, runs, refreshRuns, apiDown } = useAppData();
  const system = systems?.find((s) => s.id === systemId);

  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [runId, setRunId] = useState<string | null>(params.get('run'));
  const [selected, setSelected] = useState<string | null>(null);
  const [pickedByUser, setPickedByUser] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const loadedLatest = useRef(false);

  const { run, error: streamError } = useRun(runId);
  const running = run?.status === 'running';

  // Settings survive a page reload.
  useEffect(() => {
    try {
      const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('invariant:settings') || '{}') };
      setSettings(CLOUD ? { ...saved, engine: 'fast-check' } : saved); // online there is no Python
    } catch { /* defaults */ }
  }, []);
  const update = (patch: Partial<Settings>) => setSettings((s) => {
    const next = { ...s, ...patch };
    localStorage.setItem('invariant:settings', JSON.stringify(next));
    return next;
  });

  // With no ?run= in the URL, show this system's latest run.
  useEffect(() => {
    if (loadedLatest.current || params.get('run') || !runs) return;
    loadedLatest.current = true;
    const latest = runs.find((r) => r.system === systemId);
    if (latest) setRunId(latest.id);
  }, [runs, systemId, params]);

  // Follow the interesting rule unless the user picked one.
  useEffect(() => {
    if (!system || pickedByUser) return;
    const states = run ? Object.values(run.rules) : [];
    const pick = states.find((r) => r.status === 'failed')?.id
      ?? run?.activeRule
      ?? states.find((r) => r.firstFailure)?.id
      ?? system.rules[0]?.id;
    if (pick && pick !== selected) setSelected(pick);
  }, [run, run?.activeRule, system, pickedByUser, selected]);

  const wasRunning = useRef(false);
  useEffect(() => {
    if (wasRunning.current && !running) refreshRuns();
    wasRunning.current = running;
  }, [running, refreshRuns]);

  const start = useCallback(async () => {
    if (!system || starting || running) return;
    setStarting(true);
    setStartError(null);
    try {
      const { id } = await api.startRun({ system: system.id, engine: settings.engine, examples: settings.examples, bug: settings.bug });
      setPickedByUser(false);
      setRunId(id);
      router.replace(`/lab/${system.id}?run=${id}`, { scroll: false });
    } catch (e) {
      setStartError((e as Error).message);
    } finally {
      setStarting(false);
    }
  }, [system, starting, running, settings, router]);

  // R runs the suite (not while typing); the command palette can too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey && !e.altKey && !['INPUT', 'TEXTAREA'].includes(t.tagName)) start();
    };
    const onCmd = () => start();
    window.addEventListener('keydown', onKey);
    window.addEventListener('invariant:run', onCmd);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('invariant:run', onCmd); };
  }, [start]);

  if (systems && !system) {
    return <div className="p-10 text-fg-2">There is no system called “{systemId}”.</div>;
  }

  const def = system?.rules.find((r) => r.id === selected);
  const ruleState = run && selected ? run.rules[selected] ?? null : null;
  const states = run ? Object.values(run.rules) : [];
  const held = states.filter((r) => r.status === 'passed').length;
  const steps = states.reduce((n, r) => n + Math.max(0, r.shrinkSteps.length - 1), 0);
  const problem = apiDown ? (CLOUD ? 'The API is not reachable. Reload the page in a moment.' : 'The API is not reachable. Start it with "npm run all" in the invariant folder.')
    : startError ?? run?.error ?? streamError;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-3.5 border-b border-line px-5 py-3 md:h-[60px] md:px-7 md:py-0">
        <div className="flex items-center gap-2 text-[13px] text-muted">
          Systems <span>/</span>
          <span className="font-medium text-fg">{system?.name ?? '…'}</span>
          {run && (
            <span className="ml-1.5 rounded-md border border-white/[0.08] bg-white/5 px-[7px] py-0.5 font-mono text-[11px]">
              run {run.id} · {run.engine} · bug {run.bug ? 'on' : 'off'}
            </span>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <Segmented label="Engine" value={settings.engine} onChange={(engine) => update({ engine })}
            options={CLOUD ? [{ value: 'fast-check', label: 'fast-check' }] : [{ value: 'hypothesis', label: 'Hypothesis' }, { value: 'fast-check', label: 'fast-check' }]} />
          <Segmented label="Examples per rule" value={settings.examples} onChange={(examples) => update({ examples })}
            options={[100, 200, 500, 1000].map((n) => ({ value: n, label: n.toLocaleString() }))} />
          <Toggle label="Inject bug" on={settings.bug} onChange={(bug) => update({ bug })} />
          <button type="button" className="btn-primary" onClick={start} disabled={!system || starting || running}>
            {running ? 'Running…' : 'Run suite'}
            <span className="kbd border-white/20 bg-white/15 text-white/90">R</span>
          </button>
        </div>
      </header>

      {problem && (
        <div role="alert" className="mx-5 mt-4 flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/[0.07] px-4 py-3 text-[13px] text-fg-2 md:mx-7">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-danger-text" />
          <span className="whitespace-pre-wrap">{problem}</span>
        </div>
      )}

      {CLOUD && (
        <div className="mx-5 mt-4 text-[12.5px] text-muted md:mx-7">
          Online demo: runs use <span className="text-fg-2">fast-check</span>. Hypothesis needs Python, so it runs when you start the project on your own computer with <span className="font-mono text-fg-2">npm run all</span>.
        </div>
      )}

      {system && settings.bug && (
        <div className="mx-5 mt-4 flex items-center gap-2.5 text-[12.5px] text-muted md:mx-7">
          <Bug size={14} className="text-danger-text" />
          Planted bug: <span className="text-fg-2">{system.bug}</span>
        </div>
      )}

      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-4 p-4 md:p-5 md:px-7 lg:grid-cols-12 [&>div>div]:min-w-0">
        <motion.div className="contents" initial="hidden" animate="show">
          <motion.div custom={0} variants={rise} className="lg:col-span-8 [&>section]:h-full">
            <RuleChart run={run} rule={ruleState} def={def} onRun={start} />
          </motion.div>
          <motion.div custom={1} variants={rise} className="lg:col-span-4 [&>section]:h-full">
            <ShrinkCard run={run} rule={ruleState} />
          </motion.div>
          <motion.div custom={2} variants={rise} className="lg:col-span-5 [&>section]:h-full">
            <CodeCard systemId={systemId} def={def} />
          </motion.div>
          <motion.div custom={3} variants={rise} className="lg:col-span-4 [&>section]:h-full">
            <RulesCard defs={system?.rules ?? []} states={run?.rules} selected={selected}
              onSelect={(id) => { setSelected(id); setPickedByUser(true); }} />
          </motion.div>
          <motion.div custom={4} variants={rise} className="grid grid-cols-2 gap-3 lg:col-span-3">
            {[
              { k: 'Rules held', v: run ? <><AnimatedNumber value={held} />/{states.length}</> : '—' },
              { k: 'Shrink steps', v: run ? <AnimatedNumber value={steps} /> : '—' },
              { k: 'Run time', v: run ? (running ? <span className="text-accent-text">live</span> : fmtDuration(run.durationMs)) : '—' },
              { k: 'Seed', v: run ? <span className="num">{run.seed}</span> : '—' },
            ].map((t) => (
              <div key={t.k} className="card flex min-h-[96px] flex-col justify-between rounded-[14px] p-3.5">
                <span className="text-[12px] text-muted">{t.k}</span>
                <span className="text-[26px] font-semibold tracking-[-0.8px]">{t.v}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
