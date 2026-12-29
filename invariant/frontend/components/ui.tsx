'use client';

import { animate } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { fmtInt } from '@/lib/format';
import type { RuleStatus } from '@/lib/types';

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-[8px] bg-[linear-gradient(140deg,#9b8cff,#5b45e0)] shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_4px_14px_rgb(124_104_255/0.35)]"
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.53} height={size * 0.53} viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M2 8h3l2-5 2 10 2-5h3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

const DOT: Record<RuleStatus | 'none', string> = {
  passed: 'bg-ok shadow-[0_0_8px_var(--color-ok)]',
  failed: 'bg-danger shadow-[0_0_8px_var(--color-danger)]',
  running: 'bg-accent-hi shadow-[0_0_8px_var(--color-accent)]',
  pending: 'bg-faint',
  none: 'bg-faint',
};

export function StatusDot({ status, className = '' }: { status: RuleStatus | 'none'; className?: string }) {
  if (status === 'running') {
    return <span className={`spin inline-block h-[10px] w-[10px] shrink-0 rounded-full border-[1.5px] border-accent-hi border-t-transparent ${className}`} />;
  }
  return <span className={`inline-block h-[7px] w-[7px] shrink-0 rounded-full ${DOT[status]} ${className}`} />;
}

export function Toggle({ on, onChange, label, tone = 'danger' }: { on: boolean; onChange: (v: boolean) => void; label: string; tone?: 'danger' | 'accent' }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="btn-ghost">
      {label}
      <span className={`relative h-4 w-7 rounded-full transition-colors duration-200 ${on ? (tone === 'danger' ? 'bg-danger' : 'bg-accent') : 'bg-white/15'}`}>
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-[left] duration-200 ease-out ${on ? 'left-3.5' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[9px] border border-line bg-white/[0.04] p-[3px]">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`h-[30px] rounded-[6px] px-3 text-[12px] transition-colors ${active
              ? 'bg-white/[0.09] font-medium text-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]'
              : 'text-muted hover:text-fg-2'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function AnimatedNumber({ value, format = fmtInt, className = '' }: { value: number; format?: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(value);
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => { if (ref.current) ref.current.textContent = format(Math.round(v)); },
    });
    from.current = value;
    return () => controls.stop();
  }, [value, format]);
  return <span ref={ref} className={`num ${className}`}>{format(value)}</span>;
}

export function Spark({ values, color, width = 64, height = 18 }: { values: number[]; color: string; width?: number; height?: number }) {
  if (values.length < 2) return <svg width={width} height={height} aria-hidden><path d={`M0 ${height - 2}H${width}`} stroke="rgb(255 255 255 / 0.1)" /></svg>;
  const max = Math.max(...values, 1);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * width).toFixed(1)} ${(height - 2 - (v / max) * (height - 4)).toFixed(1)}`).join('');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none" aria-hidden>
      <path d={d} stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function Pill({ tone, children }: { tone: 'danger' | 'ok' | 'accent' | 'muted'; children: ReactNode }) {
  const tones = {
    danger: 'bg-danger/12 text-danger-text ring-danger/30',
    ok: 'bg-ok/12 text-ok-text ring-ok/30',
    accent: 'bg-accent/15 text-accent-text ring-accent/35',
    muted: 'bg-white/5 text-muted ring-white/10',
  };
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-[3px] font-mono text-[11px] ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
}
