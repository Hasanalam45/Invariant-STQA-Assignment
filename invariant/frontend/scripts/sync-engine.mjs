// Copies the systems under test and the fast-check engine from ../backend into ./engine,
// so the Next.js API routes (used on Vercel) run exactly the same code as the Express API.
// Runs automatically before `npm run dev` and `npm run build`. ./engine is generated: do not edit it.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const front = path.join(here, '..');
const backend = path.join(front, '..', 'backend', 'src');
const testsPy = path.join(front, '..', 'tests-py');
const out = path.join(front, 'engine');

if (!existsSync(backend)) {
  if (existsSync(out)) process.exit(0); // nothing to sync from, keep the last copy
  console.error('sync-engine: ../backend/src not found');
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, 'systems'), { recursive: true });
mkdirSync(path.join(out, 'engines'), { recursive: true });
for (const f of readdirSync(path.join(backend, 'systems'))) {
  if (f.endsWith('.js')) copyFileSync(path.join(backend, 'systems', f), path.join(out, 'systems', f));
}
for (const f of ['fastcheck.js', 'fastcheckProps.js']) copyFileSync(path.join(backend, 'engines', f), path.join(out, 'engines', f));

// The Hypothesis source of each rule, shown in the Lab's code card (same extraction as backend/src/server.js).
const sources = {};
for (const f of readdirSync(testsPy)) {
  const m = f.match(/^test_(\w+)\.py$/);
  if (!m) continue;
  const lines = readFileSync(path.join(testsPy, f), 'utf8').split(/\r?\n/);
  sources[m[1]] = {};
  lines.forEach((line, def) => {
    const r = line.match(/^def test_(\w+)\(/);
    if (!r) return;
    let start = def;
    while (start > 0 && lines[start - 1].trim() !== '') start -= 1;
    let end = def + 1;
    while (end < lines.length && (lines[end].trim() === '' || /^\s/.test(lines[end]))) end += 1;
    while (end > def && lines[end - 1].trim() === '') end -= 1;
    sources[m[1]][r[1]] = lines.slice(start, end).join('\n');
  });
}
writeFileSync(path.join(out, 'python-sources.json'), JSON.stringify(sources));
console.log('sync-engine: copied systems + fast-check engine into ./engine');
