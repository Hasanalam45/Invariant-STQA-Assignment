import express from 'express';
import cors from 'cors';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { SYSTEMS, byId, publicSystem } from './systems/index.js';
import { TESTS_DIR, PYTHON, checkPython } from './engines/hypothesis.js';
import { createRun, getRun, listRuns, subscribe } from './runs.js';

const PORT = Number(process.env.PORT || 4000);
const API_URL = `http://127.0.0.1:${PORT}`;

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

let python = { ok: false, version: null };
checkPython().then((p) => { python = p; });

// Pull the Hypothesis test for one rule out of its Python file, decorators included.
function pythonSource(systemId, ruleId) {
  const file = path.join(TESTS_DIR, `test_${systemId}.py`);
  if (!existsSync(file)) return '';
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  const def = lines.findIndex((l) => l.startsWith(`def test_${ruleId}(`));
  if (def < 0) return '';
  let start = def;
  while (start > 0 && lines[start - 1].trim() !== '') start -= 1;
  let end = def + 1;
  while (end < lines.length && (lines[end].trim() === '' || /^\s/.test(lines[end]))) end += 1;
  while (end > def && lines[end - 1].trim() === '') end -= 1;
  return lines.slice(start, end).join('\n');
}

const withCode = (s) => ({
  ...publicSystem(s),
  rules: s.rules.map((r) => ({ ...r, code: pythonSource(s.id, r.id) })),
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, python: { ...python, command: PYTHON }, port: PORT });
});

app.get('/api/systems', (_req, res) => res.json(SYSTEMS.map(withCode)));

app.get('/api/systems/:id', (req, res) => {
  const s = byId(req.params.id);
  if (!s) return res.status(404).json({ error: 'unknown system' });
  res.json(withCode(s));
});

// The systems under test. Hypothesis sends every generated input here.
app.post('/api/sut/:id', (req, res) => {
  const s = byId(req.params.id);
  if (!s) return res.status(404).json({ error: 'unknown system' });
  const { bug = false, ...payload } = req.body || {};
  try {
    res.json(s.module.run(payload, { bug: Boolean(bug) }));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/runs', (req, res) => {
  const { system, engine = 'hypothesis', examples = 200, seed, bug = false, rule } = req.body || {};
  const s = byId(system);
  if (!s) return res.status(400).json({ error: 'unknown system' });
  if (!['hypothesis', 'fast-check'].includes(engine)) return res.status(400).json({ error: 'engine must be hypothesis or fast-check' });
  if (rule && !s.rules.some((r) => r.id === rule)) return res.status(400).json({ error: 'unknown rule' });
  const n = Math.max(10, Math.min(2000, Math.round(Number(examples) || 200)));
  const runSeed = Number.isInteger(seed) ? seed : Math.floor(Math.random() * 100000);
  const run = createRun({ system, engine, examples: n, seed: runSeed, bug: Boolean(bug), onlyRule: rule }, { apiUrl: API_URL });
  res.status(201).json({ id: run.id });
});

app.get('/api/runs', (_req, res) => res.json(listRuns()));

app.get('/api/runs/:id', (req, res) => {
  const run = getRun(req.params.id);
  if (!run) return res.status(404).json({ error: 'unknown run' });
  res.json(run);
});

// Live updates for one run, as Server-Sent Events.
app.get('/api/runs/:id/events', (req, res) => {
  const run = getRun(req.params.id);
  if (!run) return res.status(404).end();
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);
  send({ type: 'snapshot', run });
  if (run.status !== 'running') return res.end();

  const unsubscribe = subscribe(run.id, (event) => {
    send(event);
    if (event.type === 'done' || event.type === 'error') { unsubscribe(); res.end(); }
  });
  req.on('close', unsubscribe);
});

app.listen(PORT, () => {
  console.log(`Invariant API listening on ${API_URL}`);
});
