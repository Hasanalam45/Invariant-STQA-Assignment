// The same rules as tests-py/, written as fast-check properties so the
// two libraries can be compared on identical systems and bugs.

import fc from 'fast-check';
import * as bank from '../systems/bank.js';
import * as cart from '../systems/cart.js';
import * as sorting from '../systems/sorting.js';
import * as csv from '../systems/csv.js';
import * as signup from '../systems/signup.js';

const check = (cond, message) => { if (!cond) throw new Error(message); };
const money = (c) => (c / 100).toFixed(2);

// ---------- bank ----------
const ACC = fc.constantFrom('A', 'B', 'C');
const AMT = fc.integer({ min: 1, max: 100_000 });
const dep = fc.record({ type: fc.constant('deposit'), account: ACC, amount: AMT });
const wd = fc.record({ type: fc.constant('withdraw'), account: ACC, amount: AMT });
const tr = fc.record({ type: fc.constant('transfer'), account: ACC, to: ACC, amount: AMT });
const ops = fc.array(fc.oneof(dep, wd, tr), { maxLength: 30 });
const fmtOp = (o) => (o.type === 'transfer'
  ? `transfer(${o.account}→${o.to}, ${money(o.amount)})`
  : `${o.type}(${o.account}, ${money(o.amount)})`);
const showOps = (list) => `[${list.map(fmtOp).join(', ')}]`;
const accounts = (list, bug) => bank.run({ ops: list }, { bug }).accounts;

// ---------- cart ----------
const PRICES = { apple: 120, bread: 250, milk: 99, coffee: 1299, cheese: 675 };
const SKU = fc.constantFrom(...Object.keys(PRICES).sort());
const QTY = fc.integer({ min: 1, max: 5 });
const COUPON = fc.constantFrom(null, 'SAVE10', 'FLAT20');
const add = fc.record({ type: fc.constant('add'), sku: SKU, qty: QTY }).map((a) => ({ ...a, price: PRICES[a.sku] }));
const rem = fc.record({ type: fc.constant('remove'), sku: SKU, qty: QTY });
const actions = fc.array(fc.oneof(add, rem), { maxLength: 12 });
const fmtAct = (a) => `${a.type}(${a.sku}×${a.qty})`;
const showCart = ({ actions: a, coupon, item }) => `[${a.map(fmtAct).join(', ')}]${item ? ` + item=${fmtAct(item)}` : ''}${coupon ? ` coupon=${coupon}` : ''}`;
const sizeCart = ({ actions: a, coupon, item }) => a.length + (coupon ? 1 : 0) + (item ? 1 : 0);
const runCart = (a, coupon, bug) => cart.run({ actions: a, coupon }, { bug });

// ---------- sorting ----------
const nums = fc.array(fc.integer({ min: -1000, max: 1000 }), { maxLength: 50 });
const sort = (items, bug) => sorting.run({ items }, { bug }).sorted;
const counts = (xs) => xs.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
const sameCounts = (a, b) => { const x = counts(a); const y = counts(b); return x.size === y.size && [...x].every(([k, v]) => y.get(k) === v); };

// ---------- csv ----------
const rows = fc.array(fc.string({ maxLength: 12, unit: 'grapheme' }), { minLength: 1, maxLength: 8 });
const plainChar = fc.constantFrom(...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ._-');
const plainRows = fc.array(fc.string({ unit: plainChar, maxLength: 12 }), { minLength: 1, maxLength: 8 });
const sizeRow = (f) => f.length + f.reduce((s, x) => s + x.length, 0);

// ---------- signup ----------
const lower = 'abcdefghijklmnopqrstuvwxyz';
const upper = lower.toUpperCase();
const digits = '0123456789';
const strOf = (chars, minLength, maxLength) => fc.string({ unit: fc.constantFrom(...chars), minLength, maxLength });
const usernames = strOf(lower + upper + digits, 3, 20);
const emails = fc.tuple(strOf(lower + digits, 1, 10), strOf(lower, 1, 10), strOf(lower, 2, 4)).map(([l, d, t]) => `${l}@${d}.${t}`);
const strong = fc.tuple(fc.constantFrom(...upper), fc.constantFrom(...lower), fc.constantFrom(...digits), strOf(lower + upper + digits, 5, 20)).map((p) => p.join(''));

const json = (v) => JSON.stringify(v);

export const PROPS = {
  bank: [
    { rule: 'never_negative', arb: ops, show: showOps, size: (o) => o.length,
      check: (o, bug) => { for (const [id, s] of Object.entries(accounts(o, bug))) check(s.balance >= 0, `account ${id} balance is ${money(s.balance)}`); } },
    { rule: 'deposit_withdraw_inverse', arb: fc.tuple(ops, AMT), show: ([o, a]) => `${showOps(o)} + amount=${money(a)}`, size: ([o]) => o.length + 1,
      check: ([o, a], bug) => {
        const before = accounts(o, bug).A?.balance ?? 0;
        const after = accounts([...o, { type: 'deposit', account: 'A', amount: a }, { type: 'withdraw', account: 'A', amount: a }], bug).A.balance;
        check(after === before, `balance moved from ${money(before)} to ${money(after)}`);
      } },
    { rule: 'balance_matches_history', arb: ops, show: showOps, size: (o) => o.length,
      check: (o, bug) => { for (const [id, s] of Object.entries(accounts(o, bug))) check(s.balance === s.history.reduce((a, b) => a + b, 0), `account ${id} balance differs from its history`); } },
    { rule: 'transfers_conserve_money', arb: fc.tuple(fc.array(dep, { maxLength: 10 }), fc.array(tr, { maxLength: 20 })),
      show: ([d, t]) => `${showOps(d)} + transfers=${showOps(t)}`, size: ([d, t]) => d.length + t.length,
      check: ([d, t], bug) => {
        const total = (a) => Object.values(a).reduce((s, x) => s + x.balance, 0);
        const before = total(accounts(d, bug));
        const after = total(accounts([...d, ...t], bug));
        check(after === before, `total money changed from ${money(before)} to ${money(after)}`);
      } },
  ],
  cart: [
    { rule: 'total_never_negative', arb: fc.record({ actions, coupon: COUPON }), show: showCart, size: sizeCart,
      check: (i, bug) => { const t = runCart(i.actions, i.coupon, bug).total; check(t >= 0, `total is ${money(t)}`); } },
    { rule: 'discount_within_subtotal', arb: fc.record({ actions, coupon: COUPON }), show: showCart, size: sizeCart,
      check: (i, bug) => { const r = runCart(i.actions, i.coupon, bug); check(r.discount <= r.subtotal, `discount ${money(r.discount)} is more than subtotal ${money(r.subtotal)}`); } },
    { rule: 'subtotal_is_sum_of_lines', arb: fc.record({ actions }), show: showCart, size: sizeCart,
      check: (i, bug) => {
        const model = new Map();
        for (const a of i.actions) {
          if (a.type === 'add') model.set(a.sku, (model.get(a.sku) || 0) + a.qty);
          else if (model.has(a.sku)) { const q = model.get(a.sku) - a.qty; if (q <= 0) model.delete(a.sku); else model.set(a.sku, q); }
        }
        const expected = [...model].reduce((s, [k, q]) => s + PRICES[k] * q, 0);
        const actual = runCart(i.actions, null, bug).subtotal;
        check(actual === expected, `subtotal ${money(actual)}, model says ${money(expected)}`);
      } },
    { rule: 'add_remove_inverse', arb: fc.record({ actions, coupon: COUPON, item: add }), show: showCart, size: sizeCart,
      check: (i, bug) => {
        const before = runCart(i.actions, i.coupon, bug).total;
        const after = runCart([...i.actions, i.item, { type: 'remove', sku: i.item.sku, qty: i.item.qty }], i.coupon, bug).total;
        check(after === before, `total moved from ${money(before)} to ${money(after)}`);
      } },
    { rule: 'order_does_not_matter', arb: fc.record({ actions: fc.array(add, { maxLength: 12 }), coupon: COUPON }), show: showCart, size: sizeCart,
      check: (i, bug) => {
        const f = runCart(i.actions, i.coupon, bug).total;
        const b = runCart([...i.actions].reverse(), i.coupon, bug).total;
        check(f === b, `${money(f)} one way, ${money(b)} the other`);
      } },
  ],
  sorting: [
    { rule: 'output_is_ordered', arb: nums, show: json, size: (x) => x.length,
      check: (x, bug) => { const o = sort(x, bug); check(o.every((v, k) => k === 0 || o[k - 1] <= v), `out of order: ${json(o)}`); } },
    { rule: 'same_length', arb: nums, show: json, size: (x) => x.length,
      check: (x, bug) => { const o = sort(x, bug); check(o.length === x.length, `${x.length} items in, ${o.length} out: ${json(o)}`); } },
    { rule: 'same_elements', arb: nums, show: json, size: (x) => x.length,
      check: (x, bug) => { const o = sort(x, bug); check(sameCounts(o, x), `elements changed: ${json(o)}`); } },
    { rule: 'idempotent', arb: nums, show: json, size: (x) => x.length,
      check: (x, bug) => { const o = sort(x, bug); check(json(sort(o, bug)) === json(o), 'sorting a sorted list changed it'); } },
  ],
  csv: [
    { rule: 'round_trip', arb: rows, show: json, size: sizeRow,
      check: (f, bug) => { const d = csv.run({ fields: f }, { bug }).decoded; check(json(d) === json(f), `came back as ${json(d)}`); } },
    { rule: 'field_count_preserved', arb: rows, show: json, size: sizeRow,
      check: (f, bug) => { const d = csv.run({ fields: f }, { bug }).decoded; check(d.length === f.length, `${f.length} fields in, ${d.length} out`); } },
    { rule: 'plain_fields_joined', arb: plainRows, show: json, size: sizeRow,
      check: (f, bug) => { const l = csv.run({ fields: f }, { bug }).line; check(l === f.join(','), `wrote ${json(l)}`); } },
  ],
  signup: [
    { rule: 'valid_signups_accepted', arb: fc.record({ username: usernames, email: emails, password: strong }), show: json, size: (i) => i.password.length,
      check: (i, bug) => { const r = signup.run(i, { bug }); check(r.ok, `rejected: ${r.errors.join(', ')}`); } },
    { rule: 'short_passwords_rejected', arb: fc.string({ maxLength: 7 }), show: (p) => `password=${json(p)}`, size: (p) => p.length,
      check: (p, bug) => { const r = signup.run({ username: 'student', email: 'me@uni.edu', password: p }, { bug }); check(r.errors.includes('password must be at least 8 characters'), 'short password was not flagged'); } },
    { rule: 'bad_emails_rejected', arb: fc.string({ maxLength: 30 }).filter((e) => !e.includes('@')), show: (e) => `email=${json(e)}`, size: (e) => e.length,
      check: (e, bug) => { const r = signup.run({ username: 'student', email: e, password: 'Str0ngPass' }, { bug }); check(r.errors.includes('email is not valid'), `accepted ${json(e)} as an email`); } },
    { rule: 'normalize_idempotent', arb: fc.string({ maxLength: 30 }), show: (n) => `name=${json(n)}`, size: (n) => n.length,
      check: (n) => { const a = signup.normalizeUsername(n); const b = signup.normalizeUsername(a); check(a === b, `${json(a)} became ${json(b)}`); } },
  ],
};
