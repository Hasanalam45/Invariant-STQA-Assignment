// Runs one test suite with fast-check inside this function and returns the finished run.
// fast-check needs only milliseconds, so the whole run fits in one request.
// The browser keeps the run history (Vercel functions have no disk).
import { randomUUID } from 'node:crypto';
import { runFastCheck } from '../../../engine/engines/fastcheck.js';
import { applyEvent } from '../../../lib/runReducer';
import { byId } from '../_shared.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(req) {
  const { system, engine = 'fast-check', examples = 200, seed, bug = false, rule } = await req.json().catch(() => ({}));
  const s = byId(system);
  if (!s) return Response.json({ error: 'unknown system' }, { status: 400 });
  if (engine !== 'fast-check') {
    return Response.json({ error: 'Hypothesis needs Python, so it only runs on your own computer (npm run all). Online, use fast-check.' }, { status: 400 });
  }
  if (rule && !s.rules.some((r) => r.id === rule)) return Response.json({ error: 'unknown rule' }, { status: 400 });

  const n = Math.max(10, Math.min(2000, Math.round(Number(examples) || 200)));
  const runSeed = Number.isInteger(seed) ? seed : Math.floor(Math.random() * 100000);
  const rules = s.rules.filter((r) => !rule || r.id === rule);
  const run = {
    id: randomUUID().slice(0, 8),
    system, systemName: s.name, engine, examples: n, seed: runSeed, bug: Boolean(bug), onlyRule: rule || null,
    status: 'running', error: null,
    startedAt: new Date().toISOString(), finishedAt: null, durationMs: 0,
    totalExamples: 0, activeRule: null,
    rules: Object.fromEntries(rules.map((r) => [r.id, {
      id: r.id, title: r.title, status: 'pending', examples: 0, passed: 0, samples: [], firstFailure: null,
      shrinkSteps: [], shrinkAttempts: 0, minimal: null, falsifying: '', error: '', duration: 0,
    }])),
    recent: [],
  };

  let seq = 0;
  const emit = (ev) => applyEvent(run, { ...ev, seq: ++seq });
  const started = performance.now();
  try {
    await runFastCheck({ system, examples: n, seed: runSeed, bug: Boolean(bug), onlyRule: rule }, emit);
    emit({ type: 'done', finishedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - started) });
  } catch (error) {
    emit({ type: 'error', message: error.message, finishedAt: new Date().toISOString() });
  }
  return Response.json(run);
}
