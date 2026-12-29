// A tiny Python highlighter for the code cards. Enough for test files;
// not a full tokenizer.
import type { ReactNode } from 'react';

const KEYWORDS = new Set(['def', 'for', 'in', 'if', 'elif', 'else', 'return', 'assert', 'import', 'from', 'as', 'lambda', 'not', 'and', 'or', 'is', 'None', 'True', 'False', 'with', 'while', 'del', 'class']);
const TOKEN = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|f"(?:[^"\\]|\\.)*")|(@[\w.]+)|(\b\d[\d_]*(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/gm;

export function highlightPython(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  let prev = '';
  for (const m of code.matchAll(TOKEN)) {
    const [text, comment, str, deco, num, word] = m;
    const at = m.index ?? 0;
    if (at > last) out.push(code.slice(last, at));
    let cls = '';
    if (comment) cls = 'text-[#6e717a] italic';
    else if (str) cls = 'text-warn';
    else if (deco) cls = 'text-accent-text';
    else if (num) cls = 'text-warn';
    else if (word && KEYWORDS.has(word)) cls = 'text-pink';
    else if (word && prev === 'def') cls = 'text-sky';
    else if (word && code[at + word.length] === '(') cls = 'text-[#e3e5ea]';
    out.push(cls ? <span key={key++} className={cls}>{text}</span> : text);
    if (word) prev = word;
    last = at + text.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
