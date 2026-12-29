// Builds Invariant-Presentation.pptx (native PowerPoint: text, shapes, notes, transitions,
// auto-playing entrance animations) and preview.html (same layout, for checking fit).
// Run:  set NODE_PATH=<folder with pptxgenjs, jszip> ; node build-pptx.js
const fs = require('fs');
const path = require('path');
const PptxGenJS = require('pptxgenjs');
const JSZip = require('jszip');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '..', '..');
const OUT = path.resolve(HERE, '..', 'Invariant-STQA-Presentation.pptx');
const SKILL_THEME = process.env.APPLY_THEME; // path to the pptx skill's apply_theme.js (optional)

// ---------- design tokens (px on a 1920x1080 canvas; 144 px = 1 inch)
const HEAD = 'Segoe UI Semibold', BODY = 'Segoe UI', MONO = 'Consolas', SERIF = 'Georgia';
const C = {
  bg: '08090B', bg2: '0E0F14', card: '121319', line: '262732', fg: 'F2F2F5', body: 'B9BBC6', muted: '8A8D99',
  accent: '7C68FF', accentText: 'B4A9FF', ok: '3DD68C', bad: 'FF6B6B', badSoft: 'FF9A9A', code: 'D7D8DE',
  pillFill: '16142A', pillLine: '3A3270', pillText: 'D9D3FF', violetCard: '16142A', violetLine: '4A3FA0',
};
const IN = (px) => +(px / 144).toFixed(4);
const asset = (n) => path.join(HERE, 'assets', n);
const SHOT = path.join(ROOT, 'screenshots', '02-lab-bank.png');

// ---------- element builders (o = animation order, e = effect)
const T = (runs, x, y, w, h, s = {}) => ({ t: 'text', runs: typeof runs === 'string' ? [{ text: runs }] : runs, x, y, w, h, ...s });
const R = (x, y, w, h, s = {}) => ({ t: 'rect', x, y, w, h, ...s });
const L = (x1, y1, x2, y2, s = {}) => ({ t: 'line', x1, y1, x2, y2, ...s });
const I = (file, x, y, w, h, s = {}) => ({ t: 'img', file, x, y, w, h, ...s });

const eyebrow = (text, o = 0, color = C.accentText) => T(text.toUpperCase(), 128, 128, 1664, 34, { font: MONO, size: 12, color, spacing: 2.5, o });
const title = (text, o = 1, s = {}) => T(text, 128, 176, 1664, 100, { font: HEAD, size: 36, color: C.fg, lh: 1.15, title: true, o, ...s });
const footer = (n, color = C.muted) => [
  T('Invariant · Property-based testing', 128, 990, 900, 30, { font: MONO, size: 11, color, o: 3, e: 'fade' }),
  T(String(n).padStart(2, '0'), 1592, 990, 200, 30, { font: MONO, size: 11, color, align: 'right', o: 3, e: 'fade' }),
];
const card = (x, y, w, h, s = {}) => R(x, y, w, h, { fill: s.fill || C.card, line: s.line || C.line, radius: 28, ...s });
const pill = (text, x, y, w, s = {}) => T(text, x, y, w, 46, { font: BODY, size: 13, color: s.color || C.pillText, align: 'center', valign: 'middle', fill: s.fill || C.pillFill, line: s.line || C.pillLine, radius: 23, ...s });
const pillW = (text, size = 13) => Math.round(text.length * size * 2 * 0.5 + 60);
const pillRow = (items, x, y, o, gap = 16) => {
  const out = []; let cx = x;
  for (const it of items) { const w = pillW(it); out.push(pill(it, cx, y, w, { o })); cx += w + gap; }
  return out;
};
const hi = (text) => ({ text, color: C.accentText });

// ---------- slides
const slides = [];
const add = (s) => slides.push(s);

// 1 cover
add({
  section: 'Introduction', bg: asset('bg-cover.png'), transition: 'fade',
  els: [
    R(128, 112, 64, 64, { fill: C.accent, radius: 18, o: 0 }),
    T('∿', 128, 112, 64, 64, { font: BODY, size: 22, color: 'FBFAFF', align: 'center', valign: 'middle', o: 0 }),
    T('Invariant', 212, 120, 400, 50, { font: HEAD, size: 16, color: C.fg, valign: 'middle', o: 0 }),
    T('STQA · TOPIC 3 · PROPERTY-BASED TESTING', 128, 400, 1664, 34, { font: MONO, size: 12, color: C.accentText, spacing: 2.5, o: 1 }),
    T('Break your code', 128, 446, 1664, 180, { font: HEAD, size: 75, color: 'F7F7FA', lh: 1.05, title: true, o: 2 }),
    T('before users do.', 128, 624, 1664, 190, { font: SERIF, size: 78, italic: true, color: C.accentText, lh: 1.05, o: 3 }),
    T('Testing with hundreds of random inputs, using Hypothesis', 128, 836, 1664, 46, { font: BODY, size: 16, color: 'C9CBD4', o: 5 }),
    T('Muhammad Hasan Alam · CSC-23F-012 · Submitted to Sir Fayaz · December 2026', 128, 906, 1664, 36, { font: MONO, size: 13, color: C.muted, o: 6 }),
  ],
  notes: 'Hello everyone. Our topic is property-based testing. Instead of writing test cases one by one, we write rules that must always be true, and let a library try hundreds of random inputs to break them. We built a system called Invariant to show this, using Hypothesis.',
});

// 2 problem + idea
const compare = (x, label, labelColor, statement, body, pillText, pillColor, o, hiCard) => [
  card(x, 320, 812, 440, { o, e: 'zoom', line: hiCard ? C.violetLine : C.line }),
  T(label, x + 48, 360, 716, 30, { font: MONO, size: 12, color: labelColor, spacing: 1.5, o, e: 'zoom' }),
  T(statement, x + 48, 404, 716, 130, { font: HEAD, size: 26, color: C.fg, lh: 1.2, o, e: 'zoom' }),
  T(body, x + 48, 548, 716, 100, { font: BODY, size: 15, color: C.body, lh: 1.4, o, e: 'zoom' }),
  pill(pillText, x + 48, 676, pillW(pillText), { o: o + 1, color: pillColor, fill: '14151B', line: '2C2D38' }),
];
add({
  bg: asset('bg-glowCenter.png'), transition: 'push',
  els: [
    T('THE PROBLEM AND THE IDEA', 128, 128, 1664, 34, { font: MONO, size: 12, color: C.accentText, spacing: 2.5, o: 0 }),
    T("Don't test examples. Test rules", 128, 176, 1664, 100, { font: HEAD, size: 36, color: C.fg, lh: 1.15, title: true, o: 1 }),
    ...compare(128, 'EXAMPLE TEST', C.muted, 'Deposit 50, withdraw 20, expect 30 to be left.', 'Checks only the one case someone thought of. With a planted bug switched on, it still passes.', '✕  Misses the bug', C.badSoft, 3),
    ...compare(980, 'PROPERTY TEST', C.accentText, 'No balance can ever go below zero.', 'Hypothesis tries 200+ random histories of deposits, withdrawals and transfers against this one rule.', '✓  Catches the bug', C.ok, 5, true),
    T('HOW', 128, 832, 120, 34, { font: MONO, size: 12, color: C.accentText, spacing: 1.5, o: 8 }),
    ...pillRow(['1   Generate random inputs', '2   Check the rule holds', '3   Shrink any failure to the simplest case'], 228, 824, 8),
    ...footer(2),
  ],
  notes: 'A normal test checks one example: deposit 50, withdraw 20, expect 30. It passes, and it still passes when we switch on a planted bug, because the bug only shows on inputs nobody wrote down. Property-based testing works differently. We write a rule, for example no balance can ever go below zero, and Hypothesis generates hundreds of random inputs to break it. When it finds a failure, it shrinks it to the simplest case.',
});

// 3 what we built
const stat = (x, y, n, label, o, hiCard) => [
  card(x, y, 316, 214, { o, e: 'zoom', line: hiCard ? C.violetLine : C.line }),
  T(n, x + 36, y + 22, 260, 100, { font: HEAD, size: 48, color: hiCard ? C.accentText : C.fg, o, e: 'zoom' }),
  T(label, x + 36, y + 124, 260, 76, { font: BODY, size: 14, color: C.body, lh: 1.35, o, e: 'zoom' }),
];
add({
  section: 'What we built', bg: asset('bg-glowTopRight.png'), transition: 'fade',
  els: [
    eyebrow('What we built'), title('Invariant: a lab for breaking code'),
    ...stat(128, 316, '5', 'small systems, each with a planted bug', 3),
    ...stat(472, 316, '20', 'rules that must always hold', 4),
    ...stat(128, 556, '2', 'test engines, compared', 5),
    ...stat(472, 556, '1', 'live dashboard showing every input', 6, true),
    ...pillRow(['Next.js', 'Node.js + Express'], 128, 806, 7, 12),
    ...pillRow(['Hypothesis', 'fast-check'], 128, 866, 7, 12),
    R(852, 316, 940, 614, { fill: C.bg, line: '2C2D38', radius: 4, o: 4, e: 'float' }),
    I(SHOT, 858, 322, 928, 602, { o: 4, e: 'float', alt: 'The Invariant dashboard after a Hypothesis run on the bank account with the bug on: a chart of every generated input with the first failure marked, and the shrinking steps' }),
    ...footer(3),
  ],
  notes: 'We built Invariant. It has five small systems, each with a switch that turns on a planted bug. Across them we wrote twenty rules. Every rule runs on two engines: Hypothesis, which the assignment asks for, and fast-check, its JavaScript equivalent, for comparison. The dashboard on the right shows every random input live, and the red point is where a rule broke. The website is Next.js and the server is Node.js with Express.',
});

// 4 how it works
const box = (x, k, t, body, o, hiCard) => [
  card(x, 320, 490, 330, { o, e: 'zoom', fill: hiCard ? C.violetCard : C.card, line: hiCard ? C.violetLine : C.line }),
  T(k, x + 40, 360, 410, 30, { font: MONO, size: 12, color: C.accentText, spacing: 1.5, o, e: 'zoom' }),
  T(t, x + 40, 400, 410, 60, { font: HEAD, size: 22, color: C.fg, o, e: 'zoom' }),
  T(body, x + 40, 470, 410, 160, { font: BODY, size: 15, color: C.body, lh: 1.4, o, e: 'zoom' }),
];
add({
  bg: C.bg, transition: 'push',
  els: [
    eyebrow('How it works'), title('One test run, start to finish'),
    ...box(128, 'STEP 1', 'Dashboard', 'You pick a system and press Run. Results appear live as they happen.', 3),
    L(618, 485, 714, 485, { color: C.accent, width: 2.5, arrow: true, o: 5, e: 'wipe' }),
    ...box(714, 'STEP 2', 'Server', 'Starts the chosen engine, collects every result and sends it to the dashboard.', 5, true),
    L(1204, 485, 1300, 485, { color: C.accent, width: 2.5, arrow: true, o: 7, e: 'wipe' }),
    ...box(1300, 'STEP 3', 'Hypothesis', 'Makes random inputs, sends each one to the real app and checks the rule.', 7),
    card(128, 720, 1664, 130, { o: 9, e: 'float' }),
    T([{ text: 'Every input goes through the real app, so the ' }, hi('whole system'), { text: ' is tested end to end, not just single functions.' }], 176, 720, 1568, 130, { font: BODY, size: 17, color: C.fg, valign: 'middle', o: 9 }),
    ...footer(4),
  ],
  notes: 'This is how one run works. On the dashboard you pick a system and press Run. The server starts the test engine. Hypothesis generates random inputs, sends each one to the real app, and checks the rule. Every result flows back to the dashboard live. Because each input goes through the real app, the whole system is tested, not just one function.',
});

// 5 systems
const sysRow = (y, name, what, bug, o, last) => [
  T(name, 128, y, 320, 50, { font: HEAD, size: 16, color: C.fg, valign: 'middle', o }),
  T(what, 448, y, 600, 50, { font: BODY, size: 15, color: C.body, valign: 'middle', o }),
  T(bug, 1048, y, 744, 50, { font: BODY, size: 15, color: C.badSoft, valign: 'middle', o }),
  ...(last ? [] : [L(128, y + 74, 1792, y + 74, { color: C.line, width: 1, o })]),
];
add({
  bg: C.bg2, transition: 'push',
  els: [
    eyebrow('Systems under test'), title('Five systems, each hiding one bug'),
    T('SYSTEM', 128, 318, 300, 30, { font: MONO, size: 12, color: C.muted, spacing: 1.5, o: 2, e: 'fade' }),
    T('WHAT IT DOES', 448, 318, 500, 30, { font: MONO, size: 12, color: C.muted, spacing: 1.5, o: 2, e: 'fade' }),
    T('THE PLANTED BUG', 1048, 318, 500, 30, { font: MONO, size: 12, color: C.muted, spacing: 1.5, o: 2, e: 'fade' }),
    L(128, 362, 1792, 362, { color: C.line, width: 1, o: 2, e: 'fade' }),
    ...sysRow(388, 'Bank account', 'Deposits, withdrawals, transfers', 'Checks the largest deposit instead of the balance', 3),
    ...sysRow(486, 'Shopping cart', 'Items and discount coupons', 'A coupon can push the total below zero', 4),
    ...sysRow(584, 'Sorting', 'Puts a list of numbers in order', 'Equal numbers get merged into one', 5),
    ...sysRow(682, 'CSV file', 'Saves a row of text and reads it back', 'Quote marks inside text are not handled', 6),
    ...sysRow(780, 'Sign-up form', 'Checks username, email and password', 'An 8-character password is called too short', 7, true),
    ...footer(5),
  ],
  notes: 'These are the five systems. Each is small but realistic, and each has one planted bug of the kind that slips through code review: a bank that checks the wrong number, a coupon with no limit, a sort that loses duplicates, a CSV writer that forgets quote marks, and an off-by-one in the password length.',
});

// 6 kinds of rules
const kind = (x, y, name, ex, o) => [
  card(x, y, 538, 200, { o, e: 'zoom' }),
  T(name, x + 40, y + 34, 458, 50, { font: HEAD, size: 22, color: C.fg, o, e: 'zoom' }),
  T(ex, x + 40, y + 94, 458, 80, { font: BODY, size: 15, color: C.accentText, lh: 1.35, o, e: 'zoom' }),
];
add({
  bg: C.bg, transition: 'push',
  els: [
    eyebrow('The rules'), title('Twenty rules of six kinds'),
    ...kind(128, 316, 'Always true', 'A balance never goes below zero', 2),
    ...kind(691, 316, 'Round trip', 'Save a row and read it back: same row', 3),
    ...kind(1254, 316, 'Undo', 'Deposit an amount, then withdraw it: balance unchanged', 4),
    ...kind(128, 540, 'Repeat-safe', 'Sorting twice gives the same list as sorting once', 5),
    ...kind(691, 540, 'Simple model', 'Cart total equals the sum of price × quantity', 6),
    ...kind(1254, 540, 'Order does not matter', 'Items added in any order give the same total', 7),
    T([{ text: 'One rule is rarely enough: ' }, hi('"the list is in order"'), { text: ' alone misses the sorting bug.' }], 128, 800, 1664, 50, { font: BODY, size: 16, color: C.body, o: 9 }),
    ...footer(6),
  ],
  notes: 'The hard part is finding good rules. Most fall into six patterns: something that is always true; a round trip, where saving and reading back gives the same thing; an undo; doing something twice changes nothing; comparing with a simple model; and order not mattering. We wrote twenty rules with these patterns. One rule is rarely enough: a broken sort still returns a list in order, so we also need rules about its length and contents.',
});

// 7 results
const resRow = (y, name, value, o, last) => [
  T(name, 756, y, 180, 50, { font: HEAD, size: 16, color: C.fg, valign: 'middle', o }),
  T(value, 936, y, 820, 50, { font: BODY, size: 15, color: 'E4E1FF', valign: 'middle', o }),
  ...(last ? [] : [L(756, y + 70, 1756, y + 70, { color: C.line, width: 1, o })]),
];
add({
  section: 'Results', bg: C.bg, transition: 'push',
  els: [
    eyebrow('Results · 200 random inputs per rule'), title('Every bug caught. No false alarms'),
    T('≈ 8,000', 128, 320, 560, 110, { font: HEAD, size: 48, color: C.fg, o: 3 }),
    T('random inputs on the correct code', 128, 428, 560, 40, { font: BODY, size: 15, color: C.body, o: 3 }),
    T('0', 128, 500, 560, 110, { font: HEAD, size: 48, color: C.ok, o: 4 }),
    T('false alarms with the bugs off', 128, 608, 560, 40, { font: BODY, size: 15, color: C.body, o: 4 }),
    T('5 / 5', 128, 680, 560, 110, { font: HEAD, size: 48, color: C.accentText, o: 5 }),
    T('bugs caught, by both engines', 128, 788, 560, 40, { font: BODY, size: 15, color: C.body, o: 5 }),
    card(712, 320, 1080, 540, { o: 5, e: 'float' }),
    T('EACH BUG, SHRUNK TO ITS SIMPLEST CASE', 756, 352, 900, 30, { font: MONO, size: 12, color: C.accentText, spacing: 1.5, o: 5 }),
    ...resRow(404, 'Bank', 'Deposit 1 cent, withdraw it twice → balance is negative', 6),
    ...resRow(492, 'Cart', 'Empty cart + a 20 coupon → total is −20', 7),
    ...resRow(580, 'Sorting', 'Sort two zeros → only one zero comes back', 8),
    ...resRow(668, 'CSV', 'A single quote mark → comes back empty', 9),
    ...resRow(756, 'Sign-up', 'A valid 8-character password → rejected', 10, true),
    ...footer(7),
  ],
  notes: 'With the bugs off, about eight thousand random inputs gave zero false alarms. With the bugs on, both engines caught all five bugs. On the right is the simplest failing case for each one, found automatically. Each reads like a clear bug report: an empty cart with a 20 coupon costs minus 20, and sorting two zeros gives back one zero.',
});

// 8 shrinking
const bar = (y, label, w, count, color, o, good) => [
  T(label, 128, y, 200, 40, { font: MONO, size: 12, color: good ? C.ok : C.muted, valign: 'middle', o, e: 'fade' }),
  R(328, y, w, 40, { fill: color, radius: 10, o, e: 'wipe' }),
  T(count, 1448, y, 344, 40, { font: BODY, size: 14, color: good ? C.ok : C.fg, valign: 'middle', o, e: 'fade' }),
];
add({
  bg: C.bg2, transition: 'fade',
  els: [
    eyebrow('Shrinking · bank account'), title('From 12 random steps to the 3 that matter'),
    ...bar(316, 'Found', 1100, '12 steps', 'E2596B', 2),
    ...bar(380, 'Shrink 4', 1008, '11 steps', C.accent, 4),
    ...bar(444, 'Shrink 11', 825, '9 steps', C.accent, 5),
    ...bar(508, 'Shrink 19', 642, '7 steps', C.accent, 6),
    ...bar(572, 'Shrink 23', 275, '3 steps', C.accent, 7),
    ...bar(636, 'Shrink 73', 275, '3 steps, all 1 cent', C.ok, 9, true),
    card(128, 730, 1664, 150, { fill: '0F1A16', line: '2F6B50', o: 11, e: 'float' }),
    T('Deposit 1 cent  →  withdraw 1 cent  →  withdraw 1 cent again', 168, 756, 1584, 50, { font: HEAD, size: 20, color: 'E9FFF4', o: 11 }),
    T('The balance goes to −0.01, because the check looked at the largest deposit, not the balance.', 168, 818, 1584, 40, { font: BODY, size: 15, color: '9FE3C1', o: 11 }),
    ...footer(8),
  ],
  notes: 'This is shrinking. Hypothesis first broke the rule with a random history of twelve steps, which is hard to understand. In 73 shrink steps, under two seconds, it removed everything that did not matter and made every amount one cent. What is left explains the bug by itself: deposit one cent, withdraw it, and a second withdrawal is still allowed.',
});

// 9 real bug
const col = (x, k, text, o) => [
  T(k, x, 640, 520, 30, { font: MONO, size: 12, color: 'E6E1FF', spacing: 1.5, o }),
  T(text, x, 684, 520, 170, { font: BODY, size: 16, color: 'F4F2FF', lh: 1.4, o }),
];
add({
  bg: asset('bg-violet.png'), transition: 'fade',
  els: [
    eyebrow('A real bug, not a planted one', 0, 'E6E1FF'),
    title('Hypothesis found a bug we never planted', 1, { color: 'FBFAFF' }),
    R(128, 380, 1664, 200, { fill: '2B2178', radius: 28, o: 3, e: 'zoom' }),
    T('A 7-character password was counted as 8, so it got through', 184, 380, 1560, 200, { font: HEAD, size: 32, color: 'FBFAFF', valign: 'middle', lh: 1.2, o: 3, e: 'zoom' }),
    ...col(128, 'WHY', 'Its last character was a rare symbol, and JavaScript counts that symbol as two.', 5),
    ...col(712, 'THE FIX', 'Count real characters, not the way they are stored.', 6),
    ...col(1296, 'WHY ONLY HYPOTHESIS', 'Its random text uses every language and symbol. fast-check used plain English text.', 7),
    ...footer(9, 'E6E1FF'),
  ],
  notes: 'Our favourite finding, because we did not plant it. With every bug switched off, Hypothesis still broke the short-password rule. Its password had six zeros and one rare symbol, seven characters in total. But JavaScript counts that symbol as two, so the app saw eight and accepted it. We fixed it by counting real characters. fast-check missed it because its default text is plain English. Nobody would write this test by hand.',
});

// 10 conclusion
add({
  section: 'Wrap-up', bg: asset('bg-glowLeft.png'), transition: 'fade',
  els: [
    eyebrow('Conclusion'),
    T('Rules written once.', 128, 196, 1664, 150, { font: HEAD, size: 60, color: 'F7F7FA', lh: 1.05, title: true, o: 1 }),
    T('Checked thousands of times.', 128, 340, 1664, 160, { font: SERIF, size: 62, italic: true, color: C.accentText, lh: 1.05, o: 2 }),
    T('Both engines caught every planted bug with no false alarms. fast-check was about 100× faster; Hypothesis tested the whole app and found a real bug.', 128, 540, 1400, 110, { font: BODY, size: 17, color: C.body, lh: 1.4, o: 4 }),
    T('LEARNED', 128, 712, 160, 34, { font: MONO, size: 12, color: C.accentText, spacing: 1.5, o: 6 }),
    ...pillRow(['A few rules go far', 'One rule is rarely enough', 'Random data decides what you find'], 288, 704, 6),
    T('NEXT', 128, 776, 160, 34, { font: MONO, size: 12, color: C.accentText, spacing: 1.5, o: 7 }),
    ...pillRow(['Longer action sequences', 'Run on every code change', 'Mutation testing'], 288, 768, 7),
    ...footer(10),
  ],
  notes: 'To conclude: we write rules once and the computer checks them thousands of times. Both engines caught every planted bug with no false alarms. fast-check was about a hundred times faster, while Hypothesis tested the whole app and found a real bug. We learned that a few rules go far, one rule is rarely enough, and the random data decides what you can find. Next steps would be testing longer action sequences, running the tests on every code change, and mutation testing.',
});

// 11 thanks
add({
  bg: asset('bg-thanks.png'), transition: 'fade',
  els: [
    T('Thank you.', 128, 300, 1664, 180, { font: HEAD, size: 75, color: 'F7F7FA', align: 'center', lh: 1.05, title: true, o: 0 }),
    T('Questions?', 128, 470, 1664, 190, { font: SERIF, size: 80, italic: true, color: C.accentText, align: 'center', lh: 1.05, o: 1 }),
    T('Muhammad Hasan Alam · CSC-23F-012 · Submitted to Sir Fayaz', 128, 760, 1664, 40, { font: MONO, size: 13, color: C.muted, align: 'center', o: 3 }),
  ],
  notes: 'Thank you for listening. I am happy to take questions, and I can run any system live on the dashboard.',
});

// ---------- PPTX renderer
function runOpts(r, base) {
  const o = { color: r.color || base.color, fontFace: r.font || base.font, bold: false, italic: !!(r.italic ?? base.italic) };
  if (r.br) o.breakLine = true;
  return o;
}
async function buildPptx() {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';
  pres.author = 'Muhammad Hasan Alam';
  pres.company = 'STQA';
  pres.title = 'Invariant: property-based testing with Hypothesis';
  pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };
  const anim = []; // per slide: { transition, items: [{name, o, e}] }
  let section = null;
  slides.forEach((s, si) => {
    if (s.section) { section = s.section; pres.addSection({ title: section }); }
    const slide = pres.addSlide({ sectionTitle: section });
    if (s.bg.startsWith && s.bg.length === 6) slide.background = { color: s.bg };
    else slide.background = { path: s.bg };
    const items = [];
    s.els.forEach((el, ei) => {
      const name = el.o === undefined ? `static_${ei}` : `anim_${si}_${ei}`;
      if (el.o !== undefined) items.push({ name, o: el.o, e: el.e || 'float' });
      const box = { x: IN(el.x), y: IN(el.y), w: IN(el.w), h: IN(el.h), objectName: name };
      if (el.t === 'rect') {
        slide.addShape(el.radius ? pres.ShapeType.roundRect : pres.ShapeType.rect, {
          ...box, fill: { color: el.fill || C.card }, line: el.line ? { color: el.line, width: 1 } : { type: 'none' },
          rectRadius: el.radius ? Math.min(0.5, el.radius / Math.min(el.w, el.h)) : undefined,
        });
      } else if (el.t === 'line') {
        slide.addShape(pres.ShapeType.line, {
          x: IN(el.x1), y: IN(el.y1), w: IN(el.x2 - el.x1) || 0.0001, h: IN(el.y2 - el.y1) || 0, objectName: name,
          line: { color: el.color, width: el.width || 1, endArrowType: el.arrow ? 'triangle' : undefined, beginArrowType: el.arrowStart ? 'triangle' : undefined },
        });
      } else if (el.t === 'img') {
        slide.addImage({ path: el.file, ...box, altText: el.alt || '' });
      } else {
        const base = { color: el.color || C.fg, font: el.font || BODY, italic: el.italic };
        const runs = el.runs.map((r) => ({ text: r.text, options: runOpts(r, base) }));
        const opts = {
          ...box, fontFace: base.font, fontSize: el.size || 14, color: base.color, italic: !!el.italic, bold: false,
          margin: 0, valign: el.valign || 'top', align: el.align || 'left', fit: 'none', wrap: true, isTextBox: true,
          lineSpacing: el.lh ? +(el.size * el.lh).toFixed(1) : undefined,
          charSpacing: el.spacing,
        };
        if (el.fill) {
          opts.shape = el.radius ? pres.ShapeType.roundRect : pres.ShapeType.rect;
          opts.fill = { color: el.fill };
          opts.line = el.line ? { color: el.line, width: 1 } : { type: 'none' };
          if (el.radius) opts.rectRadius = Math.min(0.5, el.radius / Math.min(el.w, el.h));
          delete opts.isTextBox;
        }
        slide.addText(runs, opts);
      }
    });
    slide.addNotes(s.notes);
    anim.push({ transition: s.transition, items });
  });
  await pres.writeFile({ fileName: OUT });
  if (SKILL_THEME) {
    const { applyTheme } = require(SKILL_THEME);
    await applyTheme(OUT, {
      name: 'Invariant Obsidian', headFontFace: HEAD, bodyFontFace: BODY,
      colors: { dk1: C.bg, lt1: C.fg, dk2: C.card, lt2: C.body, accent1: C.accent, accent2: C.accentText, accent3: C.ok, accent4: C.bad, accent5: C.muted, accent6: '4636B8', hlink: C.accentText, folHlink: C.muted },
    });
  }
  await addMotion(anim);
}

// ---------- transitions + auto-playing entrance animations (OOXML <p:transition>, <p:timing>)
function effectXml(e, spid, next, delay, first) {
  const tgt = `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`;
  const dur = { float: 800, fade: 700, zoom: 600, wipe: 700 }[e] || 700;
  const show = `<p:set><p:cBhvr><p:cTn id="${next()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>${tgt}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`;
  const fade = (filter = 'fade') => `<p:animEffect transition="in" filter="${filter}"><p:cBhvr><p:cTn id="${next()}" dur="${dur}"/>${tgt}</p:cBhvr></p:animEffect>`;
  const prop = (attr, from, to, decel) => `<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="${next()}" dur="${dur}" fill="hold"${decel ? ' decel="100000"' : ''}/>${tgt}<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="${from}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${to}"/></p:val></p:tav></p:tavLst></p:anim>`;
  let preset, sub = 0, body;
  if (e === 'fade') { preset = 10; body = show + fade(); }
  else if (e === 'wipe') { preset = 22; sub = 8; body = show + fade('wipe(left)'); }
  else if (e === 'zoom') { preset = 53; sub = 16; body = show + prop('ppt_w', '#ppt_w*0.88', '#ppt_w', true) + prop('ppt_h', '#ppt_h*0.88', '#ppt_h', true) + fade(); }
  else { preset = 42; body = show + fade() + prop('ppt_x', '#ppt_x', '#ppt_x') + prop('ppt_y', '#ppt_y+.04', '#ppt_y', true); }
  return `<p:par><p:cTn id="${next()}" presetID="${preset}" presetClass="entr" presetSubtype="${sub}" fill="hold" grpId="0" nodeType="${first ? 'afterEffect' : 'withEffect'}"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst>${body}</p:childTnLst></p:cTn></p:par>`;
}
async function addMotion(anim) {
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  for (let i = 0; i < anim.length; i++) {
    const file = `ppt/slides/slide${i + 1}.xml`;
    let xml = await zip.file(file).async('string');
    // map objectName → shape id and whether it is a text-capable <p:sp>
    const shapes = {};
    for (const m of xml.matchAll(/<p:(sp|pic|cxnSp)>([\s\S]*?)<\/p:\1>/g)) {
      const id = m[2].match(/<p:cNvPr id="(\d+)" name="([^"]*)"/);
      if (id) shapes[id[2]] = { id: id[1], sp: m[1] === 'sp' };
    }
    const items = anim[i].items.filter((it) => shapes[it.name]).sort((a, b) => a.o - b.o);
    let n = 4; const next = () => ++n;
    // the elements of one order step arrive together; steps are 110 ms apart
    const effects = items.map((it, k) => effectXml(it.e, shapes[it.name].id, next, it.o * 110 + 150, k === 0)).join('');
    const bld = items.filter((it) => shapes[it.name].sp).map((it) => `<p:bldP spid="${shapes[it.name].id}" grpId="0" animBg="1"/>`).join('');
    const timing = items.length ? `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst><p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${effects}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>${bld ? `<p:bldLst>${bld}</p:bldLst>` : ''}</p:timing>` : '';
    const transition = anim[i].transition === 'push'
      ? '<p:transition spd="med"><p:push dir="l"/></p:transition>'
      : '<p:transition spd="slow"><p:fade/></p:transition>';
    if (!xml.includes('</p:clrMapOvr>')) throw new Error(`${file}: no clrMapOvr`);
    xml = xml.replace('</p:clrMapOvr>', `</p:clrMapOvr>${transition}${timing}`);
    zip.file(file, xml);
  }
  // repack without folder entries (cloud co-editing has refused files that have them)
  const clean = new JSZip();
  for (const [name, f] of Object.entries(zip.files)) if (!f.dir) clean.file(name, await f.async('nodebuffer'), { createFolders: false });
  fs.writeFileSync(OUT, await clean.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

// ---------- HTML preview (same boxes; 1pt = 2px on the 1920 canvas)
function buildPreview() {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const ff = (f) => `'${f}'`;
  const pages = slides.map((s) => {
    const bg = s.bg.length === 6 ? `background:#${s.bg}` : `background:url('${s.bg.replace(/\\/g, '/')}') center/cover`;
    const els = s.els.map((el) => {
      if (el.t === 'rect') return `<div style="position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;background:#${el.fill};${el.line ? `outline:2px solid #${el.line};outline-offset:-2px;` : ''}border-radius:${el.radius || 0}px"></div>`;
      if (el.t === 'line') return `<div style="position:absolute;left:${el.x1}px;top:${el.y1 - (el.width || 1)}px;width:${el.x2 - el.x1}px;border-top:${(el.width || 1) * 2}px solid #${el.color}"></div>`;
      if (el.t === 'img') return `<img src="${el.file.replace(/\\/g, '/')}" style="position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px">`;
      const lh = el.lh ? `${(el.size * el.lh * 2).toFixed(1)}px` : 'normal';
      const align = el.valign === 'middle' ? 'display:flex;flex-direction:column;justify-content:center;' : '';
      const fill = el.fill ? `background:#${el.fill};outline:2px solid #${el.line};outline-offset:-2px;border-radius:${el.radius}px;` : '';
      const inner = el.runs.map((r) => `<span style="color:#${r.color || el.color};font-family:${ff(r.font || el.font)}${(r.italic ?? el.italic) ? ';font-style:italic' : ''}">${esc(r.text)}</span>${r.br ? '<br>' : ''}`).join('');
      return `<div class="t" style="position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;${align}${fill}font-family:${ff(el.font)};font-size:${el.size * 2}px;line-height:${lh};color:#${el.color};text-align:${el.align || 'left'};letter-spacing:${(el.spacing || 0) * 2}px;white-space:pre-wrap"><div>${inner}</div></div>`;
    }).join('');
    return `<section style="${bg}">${els}</section>`;
  }).join('\n');
  fs.writeFileSync(path.join(HERE, 'preview.html'), `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:1920px 1080px;margin:0}body{margin:0}section{position:relative;width:1920px;height:1080px;overflow:hidden;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}.t>div{width:100%}</style></head><body>${pages}</body></html>`);
}

buildPreview();
buildPptx().then(() => console.log('ok:', OUT, slides.length, 'slides')).catch((e) => { console.error(e); process.exit(1); });
