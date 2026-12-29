'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Logo } from './ui';

const ease = [0.16, 1, 0.3, 1] as const;

const CHIPS: { text: string; x: string; y: number; o: number; d: number; fail?: boolean }[] = [
  { text: 'deposit(A, 12.50)', x: '8%', y: 250, o: 1, d: 0 },
  { text: 'transfer(A→B, 400.00)', x: '4%', y: 410, o: 0.8, d: 1.2 },
  { text: 'withdraw(C, 3.00)', x: '14%', y: 540, o: 0.6, d: 2.1 },
  { text: '[ ]', x: '22%', y: 160, o: 0.5, d: 3 },
  { text: 'deposit(B, 1000.00)', x: '79%', y: 230, o: 1, d: 0.6 },
  { text: 'withdraw(A, 999.99)', x: '78%', y: 400, o: 0.85, d: 1.8 },
  { text: 'withdraw(B, 0.01) → −0.01', x: '72%', y: 545, o: 1, d: 0.3, fail: true },
  { text: 'deposit(C, 0.01)', x: '86%', y: 150, o: 0.5, d: 2.6 },
];

// A fixed, seeded line for the product preview.
function previewLine() {
  let seed = 5;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const pts: [number, number][] = [];
  for (let i = 0; i < 90; i++) {
    let y = 30 + rnd() * 100 + Math.sin(i / 6) * 10;
    if (i === 58) y = 172;
    if (i === 57 || i === 59) y = 138;
    pts.push([(i / 89) * 776, Math.min(y, 172)]);
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  return { d, area: `${d}L776 200L0 200Z`, fail: pts[58] };
}
const PREVIEW = previewLine();

export function Landing() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#050507] text-[#f4f4f6]">
      {/* moving perspective floor */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-10 h-[520px] overflow-hidden [perspective:600px]">
        <div className="floor-move absolute -inset-x-1/2 top-0 h-[900px] origin-top [transform:rotateX(62deg)] bg-[linear-gradient(rgb(150_130_255/0.22)_1px,transparent_1px),linear-gradient(90deg,rgb(150_130_255/0.22)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:linear-gradient(to_bottom,transparent,#000_30%,#000_70%,transparent)]" />
      </div>
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[380px] h-[520px] w-[1300px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(124_104_255/0.35),rgb(124_104_255/0.08)_55%,transparent)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[900px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(255_255_255/0.07),transparent)]" />
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06] mix-blend-overlay">
        <filter id="g2"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" /></filter>
        <rect width="100%" height="100%" filter="url(#g2)" />
      </svg>

      <header className="relative mx-auto flex h-[76px] max-w-[1240px] items-center gap-10 px-6">
        <div className="flex items-center gap-2.5"><Logo size={28} /><span className="text-[16px] font-semibold">Invariant</span></div>
        <nav className="hidden gap-7 text-[14px] text-[#b7b8c2] md:flex" aria-label="Main">
          <Link href="/learn" className="transition-colors hover:text-white">How it works</Link>
          <Link href="/lab/bank" className="transition-colors hover:text-white">Systems</Link>
          <Link href="/runs" className="transition-colors hover:text-white">Reports</Link>
        </nav>
        <Link href="/lab/bank" className="ml-auto flex h-[38px] items-center rounded-[10px] border border-white/12 bg-white/[0.06] px-4 text-[14px] font-medium transition-colors hover:bg-white/10">Open the lab</Link>
      </header>

      <section className="relative flex flex-col items-center gap-6 px-6 pt-14 text-center">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
          <Link href="/learn" className="inline-flex h-8 items-center gap-2.5 rounded-full border border-white/10 bg-white/5 pl-3.5 pr-1.5 text-[13px] text-[#c9cacf] transition-colors hover:border-white/20">
            Property-based testing with Hypothesis
            <span className="rounded-full bg-accent/25 px-2 py-[3px] font-mono text-[11px] text-[#dcd6ff]">STQA</span>
          </Link>
        </motion.div>

        <h1 className="max-w-[1000px] text-[clamp(48px,8vw,92px)] font-semibold leading-[1.02] tracking-[-0.05em]">
          {[['Break', ''], ['your', ''], ['code', ''], ['\n', ''], ['before', ''], ['users', 'serif'], ['do.', '']].map(([w, kind], i) =>
            w === '\n' ? <br key={i} /> : (
              <motion.span
                key={i}
                className={`inline-block bg-[linear-gradient(180deg,#fff_35%,#9a9ba8)] bg-clip-text pb-[0.08em] pr-[0.22em] text-transparent last:pr-0 ${kind === 'serif' ? 'font-serif font-normal italic tracking-[-0.02em]' : ''}`}
                initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ delay: 0.1 + i * 0.07, duration: 0.8, ease }}
              >
                {w}
              </motion.span>
            ))}
        </h1>

        <motion.p className="max-w-[620px] text-[18px] leading-relaxed text-[#a7a8b3]" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.7, ease }}>
          Write the rules that must always hold. Invariant throws hundreds of random inputs at them and shrinks every failure to the smallest example that still breaks.
        </motion.p>

        <motion.div className="flex flex-wrap justify-center gap-3" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.72, duration: 0.7, ease }}>
          <Link href="/lab/bank" className="btn-primary h-[50px] rounded-xl px-6 text-[15px]">Start a test run <ArrowRight size={16} /></Link>
          <Link href="/learn" className="flex h-[50px] items-center rounded-xl border border-white/12 bg-white/[0.04] px-5 text-[15px] font-medium transition-colors hover:bg-white/[0.08]">See how shrinking works</Link>
        </motion.div>
      </section>

      {CHIPS.map((c, i) => (
        <motion.div key={c.text} aria-hidden className="pointer-events-none absolute hidden lg:block" style={{ left: c.x, top: c.y }}
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: c.o, scale: 1 }} transition={{ delay: 0.45 + i * 0.05, duration: 0.6, ease }}>
          <div className={`bob whitespace-nowrap rounded-xl px-3.5 py-2.5 font-mono text-[13px] backdrop-blur-md ${c.fail
            ? 'border border-danger/55 bg-danger/16 text-[#ffb3b3] shadow-[0_0_30px_rgb(255_92_92/0.35)]'
            : 'border border-white/10 bg-white/[0.04] text-[#c9cacf]'}`} style={{ animationDelay: `-${c.d}s` }}>{c.text}</div>
        </motion.div>
      ))}

      {/* product preview rising in 3D */}
      <motion.div
        className="relative mx-auto mt-16 h-[560px] w-[min(1040px,92vw)] origin-top overflow-hidden rounded-[18px] border border-white/12 bg-[linear-gradient(180deg,rgb(22_23_29/0.96),rgb(12_13_16/0.96))] shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_-20px_80px_-20px_rgb(124_104_255/0.45)] [mask-image:linear-gradient(to_bottom,#000_45%,transparent_92%)]"
        initial={{ opacity: 0, rotateX: 38, y: 80 }} animate={{ opacity: 1, rotateX: 24, y: 0 }} transition={{ delay: 0.5, duration: 1.4, ease }}
        style={{ transformPerspective: 1800 }}
        aria-hidden
      >
        <div className="flex h-10 items-center gap-[7px] border-b border-white/[0.07] px-4">
          {[0, 1, 2].map((d) => <span key={d} className="h-2.5 w-2.5 rounded-full bg-[#2a2b33]" />)}
          <span className="ml-3.5 font-mono text-[12px] text-[#8a8b96]">invariant / bank-account / run 027</span>
        </div>
        <div className="grid h-[520px] grid-cols-[200px_minmax(0,1fr)]">
          <div className="flex flex-col gap-1.5 border-r border-white/[0.06] px-3 py-4 text-[13px]">
            {['Bank account', 'Shopping cart', 'Sorting', 'CSV codec', 'Sign-up'].map((n, i) => (
              <div key={n} className={`flex h-8 items-center gap-2 rounded-[7px] px-2.5 ${i === 0 ? 'bg-accent/14 text-white' : 'text-[#9a9ba6]'}`}>
                <span className={`h-[7px] w-[7px] rounded-full ${i === 0 ? 'bg-danger' : 'bg-ok'}`} />{n}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2.5 px-6 py-5">
            <div className="flex items-center gap-2.5">
              <span className="text-[17px] font-semibold">Balance is never negative</span>
              <span className="rounded-full bg-danger/14 px-2 py-[3px] font-mono text-[11px] text-[#ff8a8a]">Falsified · #0412</span>
            </div>
            <svg viewBox="0 0 776 200" className="w-full" fill="none">
              <defs><linearGradient id="pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c68ff" stopOpacity="0.35" /><stop offset="1" stopColor="#7c68ff" stopOpacity="0" /></linearGradient></defs>
              <path d="M0 150H776" stroke="#ff5c5c" strokeOpacity="0.45" strokeDasharray="4 6" />
              <path d={PREVIEW.area} fill="url(#pa)" />
              <motion.path d={PREVIEW.d} stroke="#b4a9ff" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.1, duration: 2, ease: [0.65, 0, 0.35, 1] }} />
              <motion.circle cx={PREVIEW.fail[0]} cy={PREVIEW.fail[1]} r="6" fill="#ff5c5c" stroke="#0c0d10" strokeWidth="2" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 2.6, type: 'spring', stiffness: 300, damping: 14 }} />
            </svg>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
