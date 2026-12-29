// Runs a system's rules with fast-check inside this Node process and
// reports the same events the Hypothesis runner does.

import fc from 'fast-check';
import { PROPS } from './fastcheckProps.js';

const yieldToEventLoop = () => new Promise((resolve) => setImmediate(resolve));

export async function runFastCheck({ system, examples, seed, bug, onlyRule }, emit) {
  const props = (PROPS[system] || []).filter((p) => !onlyRule || p.rule === onlyRule);
  for (const prop of props) {
    emit({ type: 'rule_start', rule: prop.rule });
    const state = { failed: false, last: null, attempts: 0, calls: 0 };
    const started = performance.now();

    const property = fc.asyncProperty(prop.arb, async (input) => {
      state.calls += 1;
      if (state.calls % 20 === 0) await yieldToEventLoop();
      const text = prop.show(input).slice(0, 240);
      const size = prop.size(input);
      try {
        prop.check(input, bug);
      } catch (error) {
        if (!state.failed) {
          state.failed = true;
          emit({ type: 'example', rule: prop.rule, ok: false, input: text, size, message: error.message });
        } else if (text !== state.last) {
          emit({ type: 'shrink', rule: prop.rule, input: text, size, message: error.message });
        }
        state.last = text;
        throw error;
      }
      if (state.failed) {
        state.attempts += 1;
        if (state.attempts % 20 === 0) emit({ type: 'shrink_attempts', rule: prop.rule, attempts: state.attempts });
      } else {
        emit({ type: 'example', rule: prop.rule, ok: true, input: text, size });
      }
    });

    const details = await fc.check(property, { numRuns: examples, seed });
    emit({
      type: 'rule_done',
      rule: prop.rule,
      outcome: details.failed ? 'failed' : 'passed',
      falsifying: details.failed ? `Counterexample: ${fc.stringify(details.counterexample)}\nShrunk ${details.numShrinks} time(s)` : '',
      error: details.failed ? String(details.errorInstance?.message ?? details.error ?? '') : '',
      duration: Number(((performance.now() - started) / 1000).toFixed(3)),
    });
  }
}
