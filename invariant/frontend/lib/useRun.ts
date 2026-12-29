'use client';

import { useEffect, useRef, useState } from 'react';
import { api, CLOUD } from './api';
import { getRun } from './localRuns';
import { applyEvent } from './runReducer';
import type { Run, RunEvent } from './types';

/**
 * Follows one run live over Server-Sent Events.
 * Events can arrive hundreds per second, so the run is kept in a ref and
 * React re-renders at most once per animation frame.
 */
export function useRun(runId: string | null) {
  const runRef = useRef<Run | null>(null);
  const [, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    runRef.current = null;
    setError(null);
    setVersion((v) => v + 1);
    if (!runId) return;

    let frame = 0;
    let lastSeq = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; setVersion((v) => v + 1); });
    };

    // Online the run is already finished and saved in this browser.
    if (CLOUD) {
      const saved = getRun(runId);
      runRef.current = saved ? structuredClone(saved) : null;
      if (!saved) setError('This run is not saved in this browser.');
      schedule();
      return () => { if (frame) cancelAnimationFrame(frame); };
    }

    const source = new EventSource(api.eventsUrl(runId));
    source.onmessage = (msg) => {
      const ev = JSON.parse(msg.data) as RunEvent;
      if (ev.type === 'snapshot') {
        runRef.current = ev.run;
      } else if (runRef.current) {
        if (ev.seq && ev.seq <= lastSeq) return;
        lastSeq = ev.seq ?? lastSeq;
        applyEvent(runRef.current, ev);
      }
      if (ev.type === 'done' || ev.type === 'error' || (ev.type === 'snapshot' && ev.run.status !== 'running')) {
        source.close();
      }
      schedule();
    };
    source.onerror = () => {
      if (runRef.current?.status === 'running') setError('Lost the connection to the API.');
      source.close();
      schedule();
    };

    return () => {
      source.close();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [runId]);

  return { run: runRef.current, error };
}
