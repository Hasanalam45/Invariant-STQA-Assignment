import { getRun, listRuns, saveRun } from './localRuns';
import type { Engine, Run, RunSummary, SystemDef } from './types';

/** Online (Vercel): the API runs inside this Next.js app, with fast-check only. Locally: the Express API. */
export const CLOUD = process.env.NEXT_PUBLIC_CLOUD === '1';
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? (CLOUD ? '' : 'http://localhost:4000');

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { cache: 'no-store', ...init });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

type StartBody = { system: string; engine: Engine; examples: number; seed?: number; bug: boolean; rule?: string };
const post = <T>(path: string, body: unknown) =>
  json<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const api = {
  health: () => json<{ ok: boolean; cloud?: boolean; python: { ok: boolean; version: string | null; command: string } }>('/api/health'),
  systems: () => json<SystemDef[]>('/api/systems'),
  system: (id: string) => json<SystemDef>(`/api/systems/${id}`),
  runs: async (): Promise<RunSummary[]> => (CLOUD ? listRuns() : json<RunSummary[]>('/api/runs')),
  run: async (id: string): Promise<Run> => {
    if (!CLOUD) return json<Run>(`/api/runs/${id}`);
    const run = getRun(id);
    if (!run) throw new Error('This run is not saved in this browser.');
    return run;
  },
  startRun: async (body: StartBody): Promise<{ id: string }> => {
    if (!CLOUD) return post<{ id: string }>('/api/runs', body);
    const run = await post<Run>('/api/runs', body); // online the run finishes inside the request
    saveRun(run);
    return { id: run.id };
  },
  eventsUrl: (id: string) => `${API_URL}/api/runs/${id}/events`,
};
