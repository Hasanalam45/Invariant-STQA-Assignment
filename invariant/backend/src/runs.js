// Keeps every test run: its settings, live state, and the events that
// built that state. Finished runs are saved to data/runs.json.

import { EventEmitter } from 'node:events';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { byId } from './systems/index.js';
import { runHypothesis } from './engines/hypothesis.js';
import { runFastCheck } from './engines/fastcheck.js';

const DATA_DIR = fileURLToPath(new URL('../data/', import.meta.url));
const DATA_FILE = `${DATA_DIR}runs.json`;
const KEEP_RUNS = 40;
const KEEP_SAMPLES = 400;
const KEEP_RECENT = 30;

const runs = new Map();
const bus = new EventEmitter();
bus.setMaxListeners(100);

function load() {
  if (!existsSync(DATA_FILE)) return;
  try {
    for (const run of JSON.parse(readFileSync(DATA_FILE, 'utf8'))) runs.set(run.id, run);
  } catch { /* a damaged file just means no history */ }
}

function save() {
  mkdirSync(DATA_DIR, { recursive: true });
  const finished = [...runs.values()].filter((r) => r.status !== 'running').slice(-KEEP_RUNS);
  writeFileSync(DATA_FILE, JSON.stringify(finished));
}

load();

function newRule(rule) {
  return {
    id: rule.id, title: rule.title, status: 'pending',
    examples: 0, passed: 0, samples: [], firstFailure: null,
    shrinkSteps: [], shrinkAttempts: 0, minimal: null,
    falsifying: '', error: '', duration: 0,
  };
}

// The same reducer runs in the browser (frontend/lib/runReducer.ts).
export function applyEvent(run, ev) {
  const rule = ev.rule ? run.rules[ev.rule] : null;
  switch (ev.type) {
    case 'rule_start':
      if (rule) rule.status = 'running';
      run.activeRule = ev.rule;
      break;
    case 'example':
      if (!rule) break;
      rule.examples += 1;
      run.totalExamples += 1;
      if (ev.ok) rule.passed += 1;
      rule.samples.push({ n: rule.examples, size: ev.size, ok: ev.ok });
      // Too many points: keep every other one, so the chart still spans the whole run.
      if (rule.samples.length > KEEP_SAMPLES) rule.samples = rule.samples.filter((_, i) => i % 2 === 0);
      rule.last = { n: rule.examples, input: ev.input, ok: ev.ok };
      run.recent.push({ rule: ev.rule, n: rule.examples, input: ev.input, ok: ev.ok });
      if (run.recent.length > KEEP_RECENT) run.recent.shift();
      if (!ev.ok) {
        rule.firstFailure = { n: rule.examples, input: ev.input, size: ev.size, message: ev.message };
        rule.shrinkSteps = [{ input: ev.input, size: ev.size, message: ev.message }];
        rule.minimal = rule.shrinkSteps[0];
      }
      break;
    case 'shrink':
      if (!rule) break;
      rule.shrinkSteps.push({ input: ev.input, size: ev.size, message: ev.message });
      rule.minimal = rule.shrinkSteps[rule.shrinkSteps.length - 1];
      break;
    case 'shrink_attempts':
      if (rule) rule.shrinkAttempts = ev.attempts;
      break;
    case 'rule_done':
      if (!rule) break;
      rule.status = ev.outcome === 'passed' ? 'passed' : 'failed';
      rule.falsifying = ev.falsifying || '';
      rule.error = ev.error || '';
      rule.duration = ev.duration || 0;
      if (rule.status === 'failed' && !rule.minimal) {
        rule.minimal = { input: ev.falsifying || ev.error, size: 0, message: ev.error };
      }
      break;
    case 'done':
      run.status = 'done';
      run.finishedAt = ev.finishedAt;
      run.durationMs = ev.durationMs;
      run.activeRule = null;
      break;
    case 'error':
      run.status = 'error';
      run.error = ev.message;
      run.finishedAt = ev.finishedAt;
      run.activeRule = null;
      break;
    default:
      break;
  }
  return run;
}

export function createRun({ system, engine, examples, seed, bug, onlyRule }, { apiUrl }) {
  const sys = byId(system);
  const rules = sys.rules.filter((r) => !onlyRule || r.id === onlyRule);
  const run = {
    id: randomUUID().slice(0, 8),
    system, systemName: sys.name, engine, examples, seed, bug, onlyRule: onlyRule || null,
    status: 'running', error: null,
    startedAt: new Date().toISOString(), finishedAt: null, durationMs: 0,
    totalExamples: 0, activeRule: null,
    rules: Object.fromEntries(rules.map((r) => [r.id, newRule(r)])),
    recent: [],
  };
  runs.set(run.id, run);

  let seq = 0;
  const emit = (ev) => {
    const event = { ...ev, seq: ++seq };
    applyEvent(run, event);
    bus.emit(run.id, event);
  };

  const started = performance.now();
  const engineRun = engine === 'fast-check'
    ? runFastCheck({ system, examples, seed, bug, onlyRule }, emit)
    : runHypothesis({ system, examples, seed, bug, apiUrl, onlyRule }, emit);

  engineRun
    .then(() => emit({ type: 'done', finishedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - started) }))
    .catch((error) => emit({ type: 'error', message: error.message, finishedAt: new Date().toISOString() }))
    .finally(save);

  return run;
}

export const getRun = (id) => runs.get(id);

export function listRuns() {
  return [...runs.values()].reverse().map((r) => ({
    id: r.id, system: r.system, systemName: r.systemName, engine: r.engine,
    examples: r.examples, seed: r.seed, bug: r.bug, status: r.status,
    startedAt: r.startedAt, durationMs: r.durationMs, totalExamples: r.totalExamples,
    rules: Object.values(r.rules).map((x) => ({
      id: x.id, title: x.title, status: x.status, examples: x.examples,
      shrinkSteps: x.shrinkSteps.length, minimal: x.minimal,
    })),
  }));
}

export const subscribe = (id, fn) => { bus.on(id, fn); return () => bus.off(id, fn); };
