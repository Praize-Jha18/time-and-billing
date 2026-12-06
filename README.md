# Time and Billing: Harbor & Finch Law (spec v0.2)

TypeScript module (`src/`, `tests/`) plus the Part 2 review (`part2/`). No framework, database or UI.

**Run the tests:** Node 20+, then `npm install && npm test` (and `npm run typecheck`). Part 2: `npm run test:part2` (Python 3.9+, standard library only). Step by step: [TESTING.md](TESTING.md).

**Part 2 corrected code:** the file `part2/ai_code_corrected.py` carries the code correction for the second assessment (tests in `part2/test_ai_code_corrected.py`). The original AI code is untouched in `part2/ai_code.py`; the problem list and runnable examples are in `part2/PART2_REVIEW.md`.

## Design

- `Money`: integer cents; the only place half-up rounding lives (no floats).
- `RateCard`: rate per role, immutable. A new role is one more entry; a matter override returns a new card.
- `TimeEntry`: validates itself, frozen, knows its billable tenths.
- `Matter` (abstract) with `HourlyMatter` and `FlatFeeMatter`: the only thing that differs between them is how entries are billed, so it is a subclass, not an `if`.
- `Invoice`: one matter's entries plus a discount; DRAFT -> FINALIZED -> VOIDED; entries frozen.
- `BillingLedger`: sees all invoices, so it enforces the cross-invoice rules (one active invoice per entry, flat fee once, numbering).

## Spec gaps and my decisions

| Gap | Decision (and why) |
|---|---|
| When does rounding happen? | Time rounds up per entry (`ceil(min/6)` tenths); money rounds half-up per line and once on the discounted total. |
| Round each line, or the sum? | Each line, then sum, so printed lines add up to the subtotal. |
| Floating point | Integer cents; discount as basis points. |
| Discount on flat fee | Applies to the fee (the subtotal), same as hourly. |
| Discount range | 0 to 100 inclusive, 2 decimals max; total is the rounded figure. |
| Flat-fee invoice lines | Entries listed at $0.00; subtotal is the fee. |
| Flat fee billed twice? | Once, while an invoice for it is active; voiding frees it. |
| "Active" invoice | Draft or finalized. Voided is not active. |
| Voided invoice number | Kept, never reused or renumbered (gaps are fine, duplicates are not). |
| "Year" in the number | Year of the issue date given at finalization (firm's local date), not entry dates or the clock; counter restarts each year. |
| When is it numbered? | At finalization; discarding a draft burns no number. |
| Past 9999 | Sequence just grows a digit. |
| Edit a draft? | No: discard and recreate. |
| Empty / mixed-matter / duplicate entries | Rejected. |
| Unknown role | Rejected when recorded; an override cannot invent a role. |
| Rates changing later | Fixed per matter at creation (dated history is out of scope). |
| Limits the spec skips | Description trimmed, 1-200 characters; real calendar dates; 1,440 min cap per entry (my own limit); future dates allowed. |
| Role: per entry or person? | On each entry, since people change roles. |

## One thing I would do next

Property-based tests that compare `Money` rounding and invoice totals against an independent BigInt reference model, because a silent one-cent error is the costliest bug in this domain.

AI use: [AI_LOG.md](AI_LOG.md). Short notes: [NOTES.md](NOTES.md).
