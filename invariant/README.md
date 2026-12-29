# Invariant: a property-based testing system

STQA project, Topic 3. Invariant generates hundreds of random inputs with **Hypothesis**, checks that important application rules always stay true, and shrinks every failure to the smallest input that still breaks a rule.

```
Next.js dashboard  ──HTTP / live events──►  Express API  ──spawns──►  pytest + Hypothesis
   (frontend/)                                (backend/)                  (tests-py/)
                                                  │  ▲                         │
                                                  │  └──── every input ────────┘
                                                  ▼        POST /api/sut/:system
                                         systems under test (bank, cart, sorting, CSV, sign-up)
                                         + the same rules in fast-check, for comparison
```

## What is in it

| Folder | What it is |
|---|---|
| `backend/src/systems/` | The 5 systems under test. Each has a switch that turns on a planted bug. |
| `tests-py/` | The Hypothesis test suite: 20 properties that call the systems through the API. |
| `backend/src/engines/` | Runners. `hypothesis.js` starts pytest and streams its events. `fastcheck.js` runs the same rules in fast-check. |
| `backend/test/` | Node tests: example-based tests next to property-based ones. |
| `frontend/` | Next.js dashboard. Pages: home, lab (run tests live), runs and reports, run detail with every shrink step, and learn. |
| `FINDINGS.md` | Bugs found, including one real bug that Hypothesis found on its own. |

## Systems and rules

| System | Rules (properties) | Planted bug |
|---|---|---|
| Bank account | never negative · deposit then withdraw restores the balance · balance = history total · transfers conserve money | the funds check uses the largest deposit, not the balance |
| Shopping cart | total never negative · discount ≤ subtotal · subtotal = model · add then remove restores the cart · order doesn't matter | the FLAT20 coupon is not capped |
| Sorting | ordered · same length · same elements · idempotent | duplicates are merged away |
| CSV codec | round trip · field count preserved · plain fields joined | `"` is not escaped |
| Sign-up validator | valid sign-ups accepted · short passwords rejected · bad emails rejected · normalising is stable | an 8-character password counts as too short |

## Run it

You need **Node.js 20 or newer** and **Python 3.10 or newer**.

**Easy way:** in this `invariant` folder, run

```bash
npm run all
```

It starts the API and the dashboard together in one window and opens http://localhost:3000. On the first run it also installs the packages. Press **Ctrl+C** to stop both.

**Step by step**, if you prefer:

```bash
# 1. Python packages for the test suite
pip install -r tests-py/requirements.txt

# 2. Backend (http://localhost:4000)
cd backend
npm install
npm start

# 3. Frontend (http://localhost:3000), in a second terminal
cd frontend
npm install
npm run dev
```

On Windows you can double-click **`start-invariant.bat`** to start both.

`backend/.env` sets which Python the API uses (`PYTHON=...`). Delete that line to use `python` from your PATH.

Then open http://localhost:3000, go to the lab, switch **Inject bug** on, and press **Run suite** (or the **R** key). Press **Ctrl K** to jump anywhere.

## Run the tests without the UI

```bash
# Hypothesis suite (the backend must be running)
cd tests-py
pytest -q                                  # correct code: every property holds
INVARIANT_BUG=1 pytest -q                  # bugs on: Hypothesis finds and shrinks them
#   PowerShell:  $env:INVARIANT_BUG=1; pytest -q

# Node tests (example-based next to fast-check properties)
cd backend
npm test
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | API status and Hypothesis version |
| GET | `/api/systems` | Systems, rules, and each rule's Hypothesis source |
| POST | `/api/sut/:system` | Run one input on a system (what Hypothesis calls) |
| POST | `/api/runs` | Start a run: `{ system, engine, examples, seed, bug }` |
| GET | `/api/runs` · `/api/runs/:id` | Run history and full results |
| GET | `/api/runs/:id/events` | Live run events (Server-Sent Events) |

Finished runs are saved in `backend/data/runs.json`.
