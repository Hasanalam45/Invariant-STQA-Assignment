'use client';

import { motion } from 'motion/react';
import { Spark, StatusDot } from '../ui';
import type { RuleDef, RuleState } from '@/lib/types';

export function RulesCard({ defs, states, selected, onSelect }: {
  defs: RuleDef[]; states: Record<string, RuleState> | undefined; selected: string | null; onSelect: (id: string) => void;
}) {
  return (
    <section className="card flex flex-col gap-1 p-4 lg:col-span-4">
      <h2 className="mb-2 px-1 text-[15px] font-semibold">Rules</h2>
      <ul className="flex flex-col">
        {defs.map((d, i) => {
          const s = states?.[d.id];
          const status = s?.status ?? 'pending';
          const result = status === 'failed' ? 'FAIL' : status === 'passed' ? `${s!.passed}/${s!.examples}` : status === 'running' ? `${s!.examples}` : '—';
          const color = status === 'failed' ? '#ff5c5c' : status === 'passed' ? '#3dd68c' : '#a99cff';
          return (
            <motion.li key={d.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.35 }}>
              <button
                type="button"
                onClick={() => onSelect(d.id)}
                aria-pressed={selected === d.id}
                className={`grid w-full grid-cols-[10px_minmax(0,1fr)_44px_50px] items-center gap-2.5 rounded-lg border-t border-white/5 px-2 py-2.5 text-left transition-colors ${selected === d.id ? 'bg-white/[0.05]' : 'hover:bg-white/[0.025]'}`}
              >
                <StatusDot status={status} />
                <span title={d.title} className={`truncate text-[13px] ${selected === d.id ? 'text-fg' : 'text-[#d5d7dc]'}`}>{d.title}</span>
                <Spark values={(s?.samples ?? []).slice(-24).map((x) => x.size)} color={color} width={44} />
                <span className={`num text-right font-mono text-[11px] ${status === 'failed' ? 'text-danger-text' : 'text-muted'}`}>{result}</span>
              </button>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
