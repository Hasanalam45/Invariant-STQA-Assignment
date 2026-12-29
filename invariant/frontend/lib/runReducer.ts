// Mirrors backend/src/runs.js applyEvent(): the same events build the same
// state in the browser, so the dashboard updates live from the stream.
import type { Run, RunEvent } from './types';

const KEEP_SAMPLES = 400;
const KEEP_RECENT = 30;

export function applyEvent(run: Run, ev: RunEvent): void {
  if (ev.type === 'snapshot') return;
  const rule = 'rule' in ev && ev.rule ? run.rules[ev.rule] : undefined;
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
        rule.minimal = { input: ev.falsifying || ev.error || '', size: 0, message: ev.error };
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
  }
}
