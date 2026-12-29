'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CornerDownLeft, FlaskConical, History, Home, Play } from 'lucide-react';
import { useAppData } from './AppData';

interface Item { id: string; label: string; hint: string; icon: typeof Home; run: () => void }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { systems } = useAppData();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => { router.push(href); onClose(); };
    const all: Item[] = [
      { id: 'run', label: 'Run suite', hint: 'Action', icon: Play, run: () => { window.dispatchEvent(new Event('invariant:run')); onClose(); } },
      ...(systems ?? []).map((s) => ({ id: s.id, label: s.name, hint: 'System', icon: FlaskConical, run: go(`/lab/${s.id}`) })),
      { id: 'runs', label: 'Runs & reports', hint: 'Page', icon: History, run: go('/runs') },
      { id: 'learn', label: 'Learn property-based testing', hint: 'Page', icon: BookOpen, run: go('/learn') },
      { id: 'home', label: 'Home', hint: 'Page', icon: Home, run: go('/') },
    ];
    const q = query.trim().toLowerCase();
    return q ? all.filter((i) => i.label.toLowerCase().includes(q)) : all;
  }, [query, systems, router, onClose]);

  useEffect(() => {
    if (open) { setQuery(''); setIndex(0); setTimeout(() => inputRef.current?.focus(), 10); }
  }, [open]);
  useEffect(() => setIndex(0), [query]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); items[index]?.run(); }
    else if (e.key === 'Escape') onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-[2px]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
          onMouseDown={onClose}
        >
          <motion.div
            role="dialog" aria-label="Command palette" aria-modal
            className="glass w-full max-w-[560px] overflow-hidden rounded-2xl"
            initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKey}
              placeholder="Jump to a system, page or action…"
              aria-label="Search"
              className="h-14 w-full border-b border-line bg-transparent px-5 text-[15px] text-fg placeholder:text-muted focus:outline-none"
            />
            <ul className="max-h-[340px] overflow-y-auto p-2">
              {items.map((item, i) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setIndex(i)}
                    onClick={item.run}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-[14px] ${i === index ? 'bg-white/[0.07] text-fg' : 'text-fg-2'}`}
                  >
                    <item.icon size={16} strokeWidth={1.6} className="text-muted" />
                    {item.label}
                    <span className="ml-auto text-[12px] text-muted">{item.hint}</span>
                    {i === index && <CornerDownLeft size={14} className="text-muted" />}
                  </button>
                </li>
              ))}
              {items.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-muted">Nothing matches “{query}”.</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
