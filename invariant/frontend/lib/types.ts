export type Engine = 'hypothesis' | 'fast-check';
export type RuleStatus = 'pending' | 'running' | 'passed' | 'failed';
export type RunStatus = 'running' | 'done' | 'error';

export interface RuleDef {
  id: string;
  title: string;
  text: string;
  code: string;
}

export interface SystemDef {
  id: string;
  name: string;
  summary: string;
  bug: string;
  rules: RuleDef[];
}

export interface Sample { n: number; size: number; ok: boolean }
export interface Step { input: string; size: number; message?: string }

export interface RuleState {
  id: string;
  title: string;
  status: RuleStatus;
  examples: number;
  passed: number;
  samples: Sample[];
  firstFailure: (Step & { n: number }) | null;
  shrinkSteps: Step[];
  shrinkAttempts: number;
  minimal: Step | null;
  last?: { n: number; input: string; ok: boolean };
  falsifying: string;
  error: string;
  duration: number;
}

export interface Run {
  id: string;
  system: string;
  systemName: string;
  engine: Engine;
  examples: number;
  seed: number;
  bug: boolean;
  onlyRule: string | null;
  status: RunStatus;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number;
  totalExamples: number;
  activeRule: string | null;
  rules: Record<string, RuleState>;
  recent: { rule: string; n: number; input: string; ok: boolean }[];
}

export interface RunSummary {
  id: string;
  system: string;
  systemName: string;
  engine: Engine;
  examples: number;
  seed: number;
  bug: boolean;
  status: RunStatus;
  startedAt: string;
  durationMs: number;
  totalExamples: number;
  rules: { id: string; title: string; status: RuleStatus; examples: number; shrinkSteps: number; minimal: Step | null }[];
}

export type RunEvent =
  | { type: 'snapshot'; run: Run }
  | { type: 'rule_start'; rule: string; seq?: number }
  | { type: 'example'; rule: string; ok: boolean; input: string; size: number; message?: string; seq?: number }
  | { type: 'shrink'; rule: string; input: string; size: number; message?: string; seq?: number }
  | { type: 'shrink_attempts'; rule: string; attempts: number; seq?: number }
  | { type: 'rule_done'; rule: string; outcome: string; falsifying?: string; error?: string; duration?: number; seq?: number }
  | { type: 'done'; finishedAt: string; durationMs: number; seq?: number }
  | { type: 'error'; message: string; finishedAt: string; seq?: number };
