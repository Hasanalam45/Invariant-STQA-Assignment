// Run with: npm test
// Example-based tests next to property-based ones, to show the difference.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { PROPS } from '../src/engines/fastcheckProps.js';
import * as bank from '../src/systems/bank.js';
import * as csv from '../src/systems/csv.js';

// Example-based: one hand-picked case each.
test('example: deposit then withdraw', () => {
  const { accounts } = bank.run({ ops: [
    { type: 'deposit', account: 'A', amount: 5000 },
    { type: 'withdraw', account: 'A', amount: 2000 },
  ] });
  assert.equal(accounts.A.balance, 3000);
});

test('example: csv with a comma', () => {
  assert.deepEqual(csv.run({ fields: ['a,b', 'c'] }).decoded, ['a,b', 'c']);
});

// Property-based: every rule must hold on the correct code
// and at least one rule must catch the injected bug.
for (const [system, props] of Object.entries(PROPS)) {
  test(`properties hold for ${system} (no bug)`, () => {
    for (const p of props) {
      fc.assert(fc.property(p.arb, (input) => { p.check(input, false); }), { numRuns: 300 });
    }
  });

  test(`properties catch the injected bug in ${system}`, () => {
    const caught = props.some((p) => fc.check(fc.property(p.arb, (input) => { p.check(input, true); }), { numRuns: 500 }).failed);
    assert.ok(caught, `no rule caught the ${system} bug`);
  });
}
