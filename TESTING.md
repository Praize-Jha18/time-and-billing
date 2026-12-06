# How to test this (step by step)

## Part 1: TypeScript module

1. Check Node is 20 or newer: `node --version`
2. From the project folder: `npm install`
3. Run the tests: `npm test`
   You should see every test pass (55 tests in `tests/billing.test.ts`) and no failures.
4. Type-check: `npm run typecheck`. It should print nothing.

### What the tests cover

| Area | Examples |
|---|---|
| Rounding | 1, 5, 6, 7, 13, 55, 61 minutes; half a cent up, less than half down; per-line rounding ($333.35 case) |
| Validation | 0, negative, fractional, NaN and over-a-day minutes; empty, whitespace-only and 201-character descriptions; impossible dates |
| Billing | standard rates, per-matter override, flat fee, discount on a flat fee, 0 and 100 percent discounts |
| Rules | one active invoice per entry, flat fee billed once, entries from another matter, empty invoice |
| Lifecycle | numbering, year change on Dec 31 / Jan 1, voiding frees entries, voided numbers never reused |

### Check that the tests would catch a real mistake (optional, 2 minutes)

Make one change, run `npm test`, confirm some tests fail, then undo the change.

| File | Change | Expect |
|---|---|---|
| `src/time-entry.ts` | `Math.ceil(this.minutes / 6)` to `Math.round(this.minutes / 6)` | rounding tests fail |
| `src/ledger.ts` | `i.isActive && i.entries.includes(entry)` to `i.entries.includes(entry)` | the "voiding frees entries" test fails |
| `src/matter.ts` | `activeInvoiceCount > 0` to `activeInvoiceCount < 0` | the flat-fee-once test fails |

## Part 2: corrected Python code (no installs needed)

1. `python3 part2/part2_demo.py` runs the original AI code and prints the wrong outputs.
2. `python3 part2/part2_demo_corrected.py` runs the same scenarios against `part2/ai_code_corrected.py`.
3. `python3 -m unittest discover -s part2 -v` runs the 19 tests for the corrected code. All should pass.
4. Optional mutation check: in `part2/ai_code_corrected.py` change `return -(-self.minutes // 6)` to `return round(self.minutes / 6)`; the tests should fail. Undo it afterwards.

A captured run is in [TEST_RESULTS.md](TEST_RESULTS.md).
