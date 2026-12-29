// Online (Vercel) the API has no disk, so finished runs are kept in this browser instead.
import type { Run, RunSummary } from './types';

const KEY = 'invariant:runs';
const KEEP = 25;

function load(): Run[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as Run[]; } catch { return []; }
}

export function saveRun(run: Run): void {
  const runs = [...load().filter((r) => r.id !== run.id), run].slice(-KEEP);
  try { localStorage.setItem(KEY, JSON.stringify(runs)); } catch {
    localStorage.setItem(KEY, JSON.stringify(runs.slice(-5))); // storage full: keep the newest few
  }
}

export const getRun = (id: string): Run | undefined => load().find((r) => r.id === id);

export function listRuns(): RunSummary[] {
  return load().reverse().map((r) => ({
    id: r.id, system: r.system, systemName: r.systemName, engine: r.engine,
    examples: r.examples, seed: r.seed, bug: r.bug, status: r.status,
    startedAt: r.startedAt, durationMs: r.durationMs, totalExamples: r.totalExamples,
    rules: Object.values(r.rules).map((x) => ({
      id: x.id, title: x.title, status: x.status, examples: x.examples,
      shrinkSteps: x.shrinkSteps.length, minimal: x.minimal,
    })),
  }));
}
