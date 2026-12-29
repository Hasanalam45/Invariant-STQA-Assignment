// Report content: one source, rendered to HTML/PDF and to .docx by build.mjs.
// Inline marks: **bold**, *italic*, `code`.

export const meta = {
  title: 'Invariant',
  subtitle: 'A property-based testing system built with Hypothesis and fast-check',
  course: 'Software Testing and Quality Assurance (STQA)',
  topic: 'Topic 3: Property-Based Testing System',
  rows: [
    ['Submitted by', 'Muhammad Hasan Alam'],
    ['Roll number', 'CSC-23F-012'],
    ['Submitted to', 'Sir Fayaz'],
    ['Date', 'December 2026'],
  ],
};

const SH = '../../screenshots/';

export const blocks = [
  // ───────────────────────── Abstract
  { t: 'h1', text: 'Abstract', plain: true },
  { t: 'p', text: 'Example-based tests only check the cases a developer thinks of. Property-based testing instead states a rule that must hold for *every* input, generates hundreds of random inputs, and shrinks any failing input to the simplest case. This project built **Invariant**, a web system (Next.js frontend, Node.js/Express backend) that checks 20 rules on five small systems, each with a planted bug, using **Hypothesis** and, for comparison, **fast-check**. With the bugs off there were no false alarms; with the bugs on, both engines caught all five bugs. Hypothesis also found a real bug we had not planted.' },
  { t: 'kv', rows: [['Keywords', 'property-based testing, Hypothesis, fast-check, shrinking, Next.js, Express']] },

  // ───────────────────────── 1
  { t: 'h1', num: '1', text: 'Introduction' },
  { t: 'p', text: 'A normal unit test picks one input and checks one expected result, so it is only as good as the inputs someone chose. Bugs often hide in cases nobody tried: an empty list, two equal values, a quote mark inside text. Property-based testing turns this around: we write a **property**, a rule that must always be true (for example "a balance is never negative"), and a library generates many random inputs to break it.' },
  { t: 'p', text: 'The assignment asks for a system that generates hundreds of random inputs and verifies that important rules always hold, using Hypothesis. Our objectives were to learn the technique, build a working system with a Next.js frontend and an Express backend, write meaningful rules, show that they catch real bugs, and compare Hypothesis with fast-check.' },

  // ───────────────────────── 2
  { t: 'h1', num: '2', text: 'Background' },
  { t: 'p', text: 'Property-based testing comes from the QuickCheck library for Haskell [1]. A property-based test has three parts:' },
  { t: 'ol', items: [
    '**A generator** that describes valid inputs (Hypothesis calls it a *strategy*).',
    '**A property**: code that runs the system on one input and checks a rule.',
    '**A runner** that tries many inputs and, on a failure, **shrinks** the input to the smallest one that still fails.',
  ] },
  { t: 'p', text: '**Hypothesis** [2] is the standard library for Python. Tests are pytest functions marked with `@given`, and shrinking works for any strategy without extra code [3]. **fast-check** [4] does the same for JavaScript, so it can run directly inside our Express server. Table 1 shows the kinds of rule used in this project.' },
  { t: 'table', caption: 'Table 1. Kinds of property used in Invariant', widths: [24, 76], head: ['Kind', 'Example in Invariant'], rows: [
    ['Always true', 'A bank balance is never negative.'],
    ['Round trip', 'Saving a CSV row and reading it back gives the same row.'],
    ['Undo', 'Depositing x and then withdrawing x leaves the balance unchanged.'],
    ['Repeat-safe', 'Sorting a sorted list changes nothing.'],
    ['Simple model', 'Cart subtotal equals the sum of price × quantity.'],
    ['Order independence', 'Adding cart items in any order gives the same total.'],
  ] },

  // ───────────────────────── 3
  { t: 'h1', num: '3', text: 'System design' },
  { t: 'p', text: 'Invariant runs locally with one start script. The user picks a system, an engine, the number of inputs per rule and whether the planted bug is on, then presses Run. The dashboard shows each input live, marks the first failure and plays back every shrinking step. Runs are saved and can be replayed with the same seed.' },
  { t: 'fig', src: 'architecture.png', w: 2400, h: 1040, caption: 'Figure 1. Architecture. The Express API owns the systems under test and runs both engines; the browser only talks to the API.' },
  { t: 'p', text: 'The backend is JavaScript (Node.js and Express). Python is used only for the Hypothesis tests. For a Hypothesis run, Express starts pytest; each generated input is sent back to the real API, so the whole app is tested end to end. Results are streamed to the browser live with Server-Sent Events. For a fast-check run, Express calls the systems directly.' },
  { t: 'p', text: 'Five small systems were written for the project, each with a switch that turns on one planted bug (Table 2).' },
  { t: 'table', caption: 'Table 2. Systems under test and their planted bugs', widths: [18, 40, 42], head: ['System', 'What it does', 'Planted bug'], rows: [
    ['Bank account', 'Deposits, withdrawals and transfers.', 'The funds check uses the largest earlier deposit instead of the balance.'],
    ['Shopping cart', 'Items and the coupons SAVE10 and FLAT20.', 'FLAT20 is not capped, so the total can go below zero.'],
    ['Sorting', 'A hand-written merge sort.', 'Equal values from the two halves are merged into one.'],
    ['CSV codec', 'Saves a row of text fields and reads it back.', 'Quote marks inside a field are not escaped.'],
    ['Sign-up validator', 'Checks username, email and password.', 'An 8-character password is treated as too short.'],
  ] },
  { t: 'fig', src: SH + '02-lab-bank.png', w: 1440, h: 940, caption: 'Figure 2. The Lab after a Hypothesis run on the bank with the bug on. The red point is the first failure; the card on the right shows the shrinking.' },

  // ───────────────────────── 4
  { t: 'h1', num: '4', text: 'Properties and tests' },
  { t: 'p', text: 'Each system has 3 to 5 rules, 20 in total (Table 3). Every rule is written once as a Hypothesis test and once as a fast-check property.' },
  { t: 'table', caption: 'Table 3. The 20 rules', widths: [16, 84], small: true, head: ['System', 'Rules'], rows: [
    ['Bank', 'Balance never negative · deposit then withdraw cancels out · balance matches history · transfers keep the total money the same'],
    ['Cart', 'Total never negative · discount at most the subtotal · subtotal is the sum of lines · add then remove cancels out · item order does not matter'],
    ['Sorting', 'Output is in order · same length · same elements · sorting twice equals sorting once'],
    ['CSV', 'Round trip gives the same row · field count kept · plain fields joined with commas'],
    ['Sign-up', 'Valid sign-ups accepted · passwords under 8 characters rejected · emails without "@" rejected · normalising twice equals once'],
  ] },
  { t: 'p', text: 'A Hypothesis test is a short pytest function. The strategy builds random lists of bank operations, and the body checks the rule:' },
  { t: 'code', lang: 'py', text: 'operations = st.lists(st.one_of(deposit, withdraw, transfer), max_size=30)\n\n@given(ops=operations)\ndef test_never_negative(ops):\n    for account, state in balances(ops).items():\n        assert state["balance"] >= 0' },
  { t: 'p', text: 'Amounts are whole cents to avoid rounding errors. Runs use a fixed seed and no example database, so the same seed always replays the same run. The backend also has 12 Node unit tests (all passing) that check every rule holds with the bug off and fails with it on.' },

  // ───────────────────────── 5
  { t: 'h1', num: '5', text: 'Results' },
  { t: 'p', text: 'Every system was run with both engines, with the bug off and on: 20 runs, seed 80412, 200 inputs per rule, on a 2-core Windows PC.' },
  { t: 'ul', items: [
    '**No false alarms.** With the bugs off, every rule held for about 4,000 inputs per engine.',
    '**Every bug caught.** With the bugs on, both engines caught all five bugs.',
    '**Clear failing cases.** Shrinking turned each failure into a simple case (Table 4).',
  ] },
  { t: 'table', caption: 'Table 4. Smallest failing input found by Hypothesis for each planted bug', widths: [18, 82], head: ['System', 'Smallest failing case'], rows: [
    ['Bank', 'Deposit 0.01, withdraw 0.01, withdraw 0.01 → balance −0.01'],
    ['Cart', 'Empty cart with coupon FLAT20 → total −20.00'],
    ['Sorting', 'Sorting [0, 0] returns [0]'],
    ['CSV', 'A field holding a single quote mark does not survive the round trip'],
    ['Sign-up', 'The valid 8-character password Aa000000 is rejected'],
  ] },
  { t: 'h2', num: '5.1', text: 'Shrinking example' },
  { t: 'p', text: 'Hypothesis first broke the bank rule with a random history of 12 operations. In **73 shrink steps** (1.8 seconds) it removed every operation that did not matter and pushed every amount down to 0.01. The final case explains the bug by itself: after depositing and withdrawing one cent, a second withdrawal is still allowed, because the check compares it with the largest deposit, not the balance.' },
  { t: 'h2', num: '5.2', text: 'A real bug found by Hypothesis' },
  { t: 'p', text: 'With all bugs **off**, Hypothesis still broke the short-password rule. Its password was six zeros and one rare Unicode character (U+10000): **7 characters**, yet it was accepted. JavaScript\'s `length` counts that character as two [5], so the validator saw 8. We fixed it by counting real characters (`[...password].length`). fast-check missed this bug because its default text is plain ASCII, while Hypothesis draws from all of Unicode.' },
  { t: 'h2', num: '5.3', text: 'Comparing the engines' },
  { t: 'table', caption: 'Table 5. Hypothesis compared with fast-check', widths: [26, 37, 37], head: ['Aspect', 'Hypothesis', 'fast-check'], rows: [
    ['Time per system', '3.6 to 7.8 s (real HTTP calls)', '6 to 67 ms, about 100× faster'],
    ['What is tested', 'The whole app, end to end', 'Functions inside Node'],
    ['Planted bugs caught', '5 of 5', '5 of 5'],
    ['Failing cases', 'Simpler (zeros, 1-cent amounts)', 'Slightly larger values'],
    ['Default text', 'All of Unicode: found the real bug', 'ASCII: missed it'],
  ] },

  // ───────────────────────── 6
  { t: 'h1', num: '6', text: 'Discussion and conclusion' },
  { t: 'p', text: '**What worked.** A few rules per system caught every planted bug and one real one. Shrinking made every failure easy to understand, and seeds made every run repeatable.' },
  { t: 'p', text: '**Limitations.** Sending every Hypothesis input over HTTP is about 100 times slower. Weak rules give false confidence: "output is in order" alone misses the sorting bug. What a generator can produce decides what it can find. The planted bugs were written by the same people as the rules, so they may be easier to catch than real ones.' },
  { t: 'p', text: '**Conclusion.** Invariant shows the main promise of property-based testing: rules written once were checked against thousands of random inputs, every planted bug was found and explained by a minimal case, and Hypothesis found a real bug that hand-written tests had missed. Next steps would be stateful testing of longer action sequences, running the tests on every code change, and mutation testing.' },

  // ───────────────────────── References
  { t: 'h1', text: 'References', plain: true },
  { t: 'refs', items: [
    'K. Claessen and J. Hughes, "QuickCheck: A lightweight tool for random testing of Haskell programs," in *Proc. ICFP*, 2000, pp. 268–279.',
    'D. R. MacIver, Z. Hatfield-Dodds et al., "Hypothesis: A new approach to property-based testing," *Journal of Open Source Software*, vol. 4, no. 43, p. 1891, 2019.',
    'D. R. MacIver and A. F. Donaldson, "Test-case reduction via test-case generation: Insights from the Hypothesis reducer," in *Proc. ECOOP*, 2020.',
    'N. Dubien, *fast-check: Property based testing framework for JavaScript/TypeScript*. Available: https://fast-check.dev',
    'MDN Web Docs, "String: length property." Available: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/length',
  ] },

  // ───────────────────────── Appendix
  { t: 'h1', text: 'Appendix. How to run the project', plain: true },
  { t: 'p', text: 'Requirements: Node.js 20+ and Python 3.10+. On Windows, run `invariant\\start-invariant.bat`; it starts the backend (port 4000) and the dashboard (port 3000) and opens the browser. Otherwise: `pip install -r tests-py/requirements.txt`, then `npm install` and `npm start` in `backend/`, and `npm install` and `npm run dev` in `frontend/`.' },
];
