'use client';

import { motion } from 'motion/react';
import { highlightPython } from '@/lib/highlight';
import type { RuleDef } from '@/lib/types';

export function CodeCard({ systemId, def }: { systemId: string; def: RuleDef | undefined }) {
  const lines = (def?.code || '# select a rule to see its Hypothesis test').split('\n');
  return (
    <section className="card-sunken flex min-h-[300px] flex-col overflow-hidden lg:col-span-5">
      <div className="flex h-10 items-center gap-2 border-b border-line px-3.5 font-mono text-[12px] text-muted">
        <span className="h-[9px] w-[9px] rounded-full bg-[#2a2c33]" />
        <span className="h-[9px] w-[9px] rounded-full bg-[#2a2c33]" />
        <span className="ml-1.5">tests-py/test_{systemId}.py</span>
        <span className="ml-auto rounded-md bg-accent/15 px-1.5 py-0.5 text-[10.5px] text-accent-text">Hypothesis</span>
      </div>
      <motion.pre
          key={def?.id ?? 'none'}
          initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
          className="min-w-0 flex-1 overflow-auto p-4 font-mono text-[12.5px] leading-[1.75] text-fg-2"
        >
          {lines.map((l, i) => (
            <div key={i} className="flex gap-4 whitespace-pre">
              <span className="w-4 shrink-0 select-none text-right text-faint">{i + 1}</span>
              <span>{highlightPython(l)}</span>
            </div>
          ))}
        </motion.pre>
    </section>
  );
}
