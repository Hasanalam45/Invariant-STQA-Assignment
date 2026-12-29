# Findings log

Bugs found while building and running Invariant. Use these in the report.

## Real bug found by Hypothesis (not planted)

- **Date:** 2026-12-22
- **System:** Sign-up validator, with the injected bug switched OFF.
- **Rule broken:** `short_passwords_rejected`, which says any password under 8 characters is refused.
- **Failing input Hypothesis found:** `"000000𐀀"`. That is 7 characters, and the last one is outside the Basic Multilingual Plane.
- **Cause:** JavaScript's `String.length` counts UTF-16 code units, and `𐀀` takes two of them. The validator therefore saw 8 "characters" and accepted the password.
- **Fix:** count code points with `[...password].length`. See `backend/src/systems/signup.js`.
- **Why it matters:** we never wrote a test with emoji or rare scripts, and Hypothesis's `st.text()` generates the full Unicode range by default. The fast-check property uses `fc.string()`, which generates ASCII by default, so it did not find this bug. That is a useful point for the comparison section.

## Results matrix (2026-12-22, seed 80412, 200 examples per rule)

| Engine | System | Bug | Inputs | Time | Rules broken | Smallest failing input |
|---|---|---|---|---|---|---|
| fast-check | bank | off | 800 | 67 ms | none | |
| fast-check | cart | off | 1,000 | 37 ms | none | |
| fast-check | sorting | off | 800 | 11 ms | none | |
| fast-check | csv | off | 600 | 20 ms | none | |
| fast-check | signup | off | 800 | 13 ms | none | |
| fast-check | bank | on | 687 | 34 ms | never_negative | `[deposit(C, 510.30), transfer(C→A, 0.01), transfer(C→A, 510.30)]` |
| fast-check | cart | on | 642 | 23 ms | total_never_negative, discount_within_subtotal | `[] coupon=FLAT20` |
| fast-check | sorting | on | 406 | 6 ms | same_length, same_elements | `[5,5]` |
| fast-check | csv | on | 600 | 17 ms | round_trip | `["\""]` |
| fast-check | signup | on | 610 | 7 ms | valid_signups_accepted | password `Aa0aaaaa` |
| Hypothesis | bank | off | 800 | 6.4 s | none | |
| Hypothesis | cart | off | 1,000 | 6.9 s | none | |
| Hypothesis | sorting | off | 800 | 5.3 s | none | |
| Hypothesis | csv | off | 600 | 4.3 s | none | |
| Hypothesis | signup | off | 798 | 4.8 s | none | |
| Hypothesis | bank | on | 625 | 7.8 s | never_negative | `[deposit(B, 0.01), withdraw(B, 0.01), withdraw(B, 0.01)]` |
| Hypothesis | cart | on | 616 | 5.8 s | total_never_negative, discount_within_subtotal | `[] coupon=FLAT20` |
| Hypothesis | sorting | on | 428 | 4.1 s | same_length, same_elements | `[0, 0]` |
| Hypothesis | csv | on | 405 | 3.6 s | round_trip | `fields=["\""]` |
| Hypothesis | signup | on | 599 | 4.1 s | valid_signups_accepted | password `Aa000000` |

**What it shows**
- Both engines caught all 5 planted bugs and raised no false alarms on the correct code.
- fast-check is about 100× faster here because it calls the code directly inside Node. Hypothesis sends every input over HTTP to the Express API, which is slower but tests the real API end to end.
- Hypothesis shrinks further. For the bank bug it reached the simplest possible values (0.01, all on one account). fast-check stopped at 3 operations that still used 510.30. Hypothesis also shrinks numbers towards 0 (`[0, 0]`, `Aa000000`), while fast-check keeps the first values it found (`[5,5]`).
- Hypothesis's default `st.text()` covers all of Unicode, so it found the real `String.length` bug. fast-check's default `fc.string()` does not, so it missed it.

## Planted bugs, with the smallest case Hypothesis shrank each one to

| System | Planted bug | Rule(s) that caught it | Smallest failing case |
|---|---|---|---|
| Bank account | the funds check compares with the largest deposit, not the balance | never_negative | 12 operations shrunk in 74 steps to `[deposit(B, 0.01), withdraw(B, 0.01), withdraw(B, 0.01)]` (seed 80412) |
| Shopping cart | the FLAT20 coupon is not capped at the subtotal | total_never_negative, discount_within_subtotal | `[] coupon=FLAT20` → total −20.00 |
| Sorting | equal values from the two halves are merged into one | same_length, same_elements | `[0, 0]` → `[0]` |
| CSV codec | `"` inside a field is not escaped | round_trip | `['"']` → `['']` |
| Sign-up | an 8-character password counts as too short | valid_signups_accepted | `password=Aa000000` |
