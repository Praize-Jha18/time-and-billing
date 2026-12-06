# Part 2: Review of the AI-written code

The code under review is in `ai_code.py` (unchanged). `part2_demo.py` runs every example below.

## Problems, ordered by damage

| # | What is wrong | Why it matters to the firm | What I would do |
|---|---|---|---|
| 1 | `entries = []` is a **class attribute** on `Invoice`, so every invoice shares one list. | One client's work appears on another client's invoice: wrong bills and a confidentiality leak. | Create `self.entries = []` in `__init__`. |
| 2 | `round(minutes / 60, 1)` rounds to the **nearest** tenth, not up. | Under-billing: 1 and 2 minutes bill $0, and 9 minutes bills 0.1h instead of 0.2h. | `ceil(minutes / 6)` tenths, using integers. |
| 3 | The invoice **ignores matters**: no flat-fee support, no per-matter rate override, entries from different matters can share one invoice. | Flat-fee clients are billed by the hour, and one invoice can mix clients. | Model a matter with hourly and flat-fee billing; one invoice covers one matter. |
| 4 | **No lifecycle**: no finalize, void or invoice number; `add()` works forever. | A sent invoice can still change; nothing frees entries on void. | Draft -> finalized -> voided state machine, with numbering. |
| 5 | **The same entry can be added twice**, to one invoice or to several. | Double billing. | A component that sees all invoices enforces one active invoice per entry. |
| 6 | **Float money** and Python's `round()` (banker's rounding on binary floats). | Totals can be off by a cent; disputes follow. | Integer cents or `Decimal` with explicit half-up rounding. |
| 7 | **No validation**: negative minutes, discount outside 0-100, wrong-case role, missing description. | Negative bills, totals larger than the subtotal, and an unhelpful `KeyError`. | Validate on construction, with clear error messages. |
| 8 | **Missing spec fields**: no person, no date, the 200-character description limit is not enforced. | The invoice cannot say who did the work or when. | Add and validate them. |
| 9 | **Rates are a hardcoded global dict** with lowercase role names. | Adding a role or an override means editing global state. | Injectable rate card. |
| 10 | `entries` is public and mutable, and the invoice only exposes `total()`, not lines, subtotal or discount. | Cannot show the parts of the bill, and anyone can edit it from outside. | Read-only lines, subtotal, discount and total. |
| 11 | **No tests.** | Nothing would have caught any of the above. | Tests for edge cases and rounding. |

## A runnable example (output from `python3 part2_demo.py`)

```
Jones's invoice total (Jones has no entries!)     -> 400.0      # problem 1
associate, 1 min amount (spec: 1 tenths)          -> 0.0        # problem 2
associate, 2 min amount (spec: 1 tenths)          -> 0.0
associate, 9 min amount (spec: 2 tenths)          -> 25.0       # should be 50.0
$25.00 less 0.06% (exact 24.985 -> half-up 24.99) -> 24.98      # problem 6
discount=150% on $400 total                       -> -200.0     # problem 7
-60 minutes total                                 -> -400.0     # problem 7
role 'Partner' (capital P)                        -> KeyError: 'Partner'
same entry twice + a different matter             -> 1200.0     # problems 3 and 5
```

The 9-minute case: 9 / 60 = 0.15, and `round(0.15, 1)` returns 0.1 (the float is just below 0.15). The spec requires 0.2.

## What went wrong when the AI wrote it, and what I would ask differently

The task given to the AI looks like "implement the classes from the spec". The AI made up a rounding rule (nearest tenth), skipped flat fees, states and one-matter-per-invoice, wrote no tests and never flagged an unclear rule.

I would ask differently:

1. Paste the whole spec and ask for the ambiguities and contradictions **before** any code.
2. Require integer cents (or `Decimal`) and state the rounding rule exactly.
3. Ask for validation of every input rule in the spec.
4. Ask for tests of edge cases and rounding, where a test must fail if the code is wrong.
5. Ask it to list every assumption it made.

## Corrected code

The file `ai_code_corrected.py` carries the code correction for this part. It uses `Decimal` money, rounds time up, gives each invoice its own list, validates input, keeps one matter per invoice, blocks double billing and edits after finalizing, and supports flat-fee matters and per-matter rate overrides. Invoice numbering, a cross-invoice ledger, flat-fee-billed-once and rate cards are only in the TypeScript module (`../src`).

Run `python3 part2_demo_corrected.py` to see the same scenarios behave correctly:

```
Jones's invoice total (Jones has no entries)    -> 0.00
associate, 1 min amount (spec: 1 tenths)        -> 25.00
associate, 9 min amount (spec: 2 tenths)        -> 50.00
$25.00 less 0.06% (exact 24.985 -> half-up 24.99) -> 24.99
discount=150% on $400                           -> BillingError: Discount must be 0 to 100 ...
-60 minutes                                     -> BillingError: Minutes must be a whole number from 1 to 1440 ...
same entry added twice                          -> BillingError: That time entry is already on an active invoice
```

Tests: `python3 -m unittest discover -s part2 -v` (19 tests).
