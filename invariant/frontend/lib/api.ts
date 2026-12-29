import type { Engine, Run, RunSummary, SystemDef } from './types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { cache: 'no-store', ...init });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => json<{ ok: boolean; python: { ok: boolean; version: string | null; command: string } }>('/api/health'),
  systems: () => json<SystemDef[]>('/api/systems'),
  system: (id: string) => json<SystemDef>(`/api/systems/${id}`),
  runs: () => json<RunSummary[]>('/api/runs'),
  run: (id: string) => json<Run>(`/api/runs/${id}`),
  startRun: (body: { system: string; engine: Engine; examples: number; seed?: number; bug: boolean; rule?: string }) =>
    json<{ id: string }>('/api/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  eventsUrl: (id: string) => `${API_URL}/api/runs/${id}/events`,
};
