'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Check, Minimize2, Shuffle, X } from 'lucide-react';
import { highlightPython } from '@/lib/highlight';

const ease = [0.16, 1, 0.3, 1] as const;
const inView = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6, ease },
};

const EXAMPLE_TEST = `def test_withdraw():
    acc = Account()
    acc.deposit(50_00)
    acc.withdraw(20_00)
    assert acc.balance == 30_00`;

const PROPERTY_TEST = `@given(ops=st.lists(operations()))
def test_never_negative(ops):
    acc = Account()
    for op in ops:
        op.apply(acc)
    assert acc.balance >= 0`;

// Real shrink steps from a Hypothesis run on the bank system (seed 80412).
const SHRINK = [
  '[deposit(A, 5.99), deposit(B, 1.60), deposit(C, 50.48), transfer(B→A, 58.06), deposit(B, 4.27), transfer(C→B, 21.02), transfer(B→B, 34.80), withdraw(C, 31.17), transfer(B→A, 55.99), withdraw(A, 17.02), deposit(A, 434.02)]',
  '[deposit(A, 5.99), deposit(A, 1.60), deposit(C, 50.48), deposit(A, 117.67), deposit(A, 4.27), transfer(C→A, 21.02), deposit(A, 19.16), withdraw(C, 31.17)]',
  '[deposit(A, 0.01), deposit(C, 50.48), transfer(C→A, 21.02), withdraw(C, 31.17)]',
  '[deposit(B, 50.48), withdraw(B, 31.17), withdraw(B, 21.02)]',
  '[deposit(B, 31.17), withdraw(B, 0.01), withdraw(B, 31.17)]',
  '[deposit(B, 0.01), withdraw(B, 0.01), withdraw(B, 0.01)]',
];

const STRATEGIES = [
  ['st.integers(1, 100_000)', 'Whole numbers in a range, with 0, edges and small values tried early'],
  ['st.text()', 'Any Unicode text, including emoji and rare scripts'],
  ['st.lists(x, max_size=30)', 'Lists of anything, from empty to long'],
  ['st.sampled_from([...])', 'One item from a fixed list, such as account names'],
  ['st.builds(f, a, b)', 'Calls f with generated arguments to build objects'],
  ['st.one_of(a, b, c)', 'Mixes strategies, such as deposits, withdrawals and transfers'],
];

const KINDS = [
  ['Invariant', 'Something that is always true', 'Balance is never negative'],
  ['Round trip', 'Encode, then decode, gives the input back', 'CSV decode(encode(row)) == row'],
  ['Inverse', 'One operation undoes another', 'Add then remove restores the cart'],
  ['Idempotence', 'Doing it twice equals doing it once', 'sort(sort(x)) == sort(x)'],
  ['Model / oracle', 'Compare with a simpler, trusted version', 'Subtotal matches a tiny model cart'],
  ['Commutativity', 'Order does not change the result', 'Adding items in any order'],
];

function Code({ code, title, tone }: { code: string; title: string; tone: 'muted' | 'accent' }) {
  return (
    <div className="card-sunken overflow-hidden">
      <div className="flex h-10 items-center gap-2 border-b border-line px-4 text-[12px]">
        <span className={tone === 'accent' ? 'text-accent-text' : 'text-muted'}>{title}</span>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.75] text-fg-2">
        {code.split('\n').map((l, i) => <div key={i} className="whitespace-pre">{highlightPython(l)}</div>)}
      </pre>
    </div>
  );
}

export default function LearnPage() {
  const [step, setStep] = useState(0);
  const sizes = SHRINK.map((s) => s.split('),').length);

  return (
    <div className="mx-auto w-full max-w-[1080px] px-5 py-10 md:px-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
        <div className="label">Learn</div>
        <h1 className="mt-3 max-w-[820px] text-[clamp(34px,5vw,54px)] font-semibold leading-[1.04] tracking-[-0.04em]">
          Example tests check what you thought of. <span className="font-serif font-normal italic text-accent-text">Property tests</span> check what you didn’t.
        </h1>
        <p className="mt-5 max-w-[640px] text-[16px] leading-relaxed text-muted">
          Instead of writing one input and one expected answer, you write a rule that must hold for every input. Hypothesis then generates hundreds of inputs to try to break it.
        </p>
      </motion.div>

      <motion.div {...inView} className="mt-12 grid gap-4 md:grid-cols-2">
        <Code title="Example-based: one case you chose" code={EXAMPLE_TEST} tone="muted" />
        <Code title="Property-based: a rule for every case" code={PROPERTY_TEST} tone="accent" />
      </motion.div>

      <motion.h2 {...inView} className="mt-20 text-[26px] font-semibold tracking-[-0.6px]">The loop Hypothesis runs</motion.h2>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          { icon: Shuffle, t: 'Generate', d: 'Strategies describe the shape of valid input. Hypothesis draws hundreds of examples, starting simple and growing more complex.' },
          { icon: Check, t: 'Check', d: 'Every example runs through the test. The assert is the rule. One failure is enough to prove the rule wrong.' },
          { icon: Minimize2, t: 'Shrink', d: 'A failing input is usually large and messy, so Hypothesis keeps removing and simplifying parts while it still fails.' },
        ].map((c, i) => (
          <motion.div key={c.t} {...inView} transition={{ ...inView.transition, delay: i * 0.1 }} className="card flex flex-col gap-3 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-text ring-1 ring-inset ring-accent/30"><c.icon size={18} /></div>
            <div className="font-mono text-[11px] text-muted">STEP {i + 1}</div>
            <h3 className="text-[18px] font-semibold">{c.t}</h3>
            <p className="text-[14px] leading-relaxed text-muted">{c.d}</p>
          </motion.div>
        ))}
      </div>

      <motion.section {...inView} className="card mt-20 p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="label">Try it</div>
            <h2 className="mt-2 text-[26px] font-semibold tracking-[-0.6px]">Watch a real failure shrink</h2>
            <p className="mt-2 max-w-[560px] text-[14px] text-muted">These are real steps from a Hypothesis run on the bank account with the bug switched on.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setStep(0)} disabled={step === 0}>Reset</button>
            <button type="button" className="btn-primary" onClick={() => setStep((s) => Math.min(s + 1, SHRINK.length - 1))} disabled={step === SHRINK.length - 1}>
              Shrink <ArrowRight size={14} />
            </button>
          </div>
        </div>
        <div className="mt-6 flex items-center gap-3">
          {sizes.map((n, i) => (
            <div key={i} className="flex flex-1 flex-col gap-1.5">
              <div className="h-1.5 rounded-full bg-white/5">
                <motion.div className={`h-1.5 rounded-full ${i < step ? 'bg-accent-hi/40' : i === step ? (step === SHRINK.length - 1 ? 'bg-ok' : 'bg-accent-hi') : 'bg-transparent'}`}
                  animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.5, ease }} />
              </div>
              <span className="num font-mono text-[11px] text-muted">{n} ops</span>
            </div>
          ))}
        </div>
        <div className="mt-5 min-h-[110px] rounded-xl border border-line bg-sunken p-4 font-mono text-[13px] leading-relaxed">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(4px)' }} transition={{ duration: 0.3 }}>
              <div className="break-words text-fg-2">{SHRINK[step]}</div>
              <div className="mt-2 flex items-center gap-2 text-danger-text"><X size={14} /> balance below zero: still fails</div>
            </motion.div>
          </AnimatePresence>
        </div>
        {step === SHRINK.length - 1 && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 text-[14px] text-fg-2">
            Three operations, all one cent. The bug is plain to see: after the money is gone, a second withdrawal is still allowed, because the check compares with the largest deposit instead of the balance.
          </motion.p>
        )}
      </motion.section>

      <motion.h2 {...inView} className="mt-20 text-[26px] font-semibold tracking-[-0.6px]">Kinds of property used in this project</motion.h2>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {KINDS.map(([k, d, e], i) => (
          <motion.div key={k} {...inView} transition={{ ...inView.transition, delay: (i % 3) * 0.08 }} className="card flex flex-col gap-2 p-5">
            <h3 className="text-[16px] font-semibold">{k}</h3>
            <p className="text-[13px] text-muted">{d}</p>
            <p className="mt-auto pt-2 font-mono text-[12px] text-accent-text">{e}</p>
          </motion.div>
        ))}
      </div>

      <motion.h2 {...inView} className="mt-20 text-[26px] font-semibold tracking-[-0.6px]">Strategies: how Hypothesis describes input</motion.h2>
      <motion.div {...inView} className="card mt-6 divide-y divide-white/5">
        {STRATEGIES.map(([s, d]) => (
          <div key={s} className="grid gap-1 px-5 py-4 md:grid-cols-[300px_1fr] md:gap-6">
            <code className="font-mono text-[13px] text-accent-text">{s}</code>
            <span className="text-[14px] text-fg-2">{d}</span>
          </div>
        ))}
      </motion.div>

      <motion.div {...inView} className="mt-20 flex flex-col items-center gap-5 pb-10 text-center">
        <h2 className="text-[30px] font-semibold tracking-[-0.8px]">Now break something yourself.</h2>
        <Link href="/lab/bank" className="btn-primary h-12 rounded-xl px-6 text-[15px]">Open the lab <ArrowRight size={16} /></Link>
      </motion.div>
    </div>
  );
}
