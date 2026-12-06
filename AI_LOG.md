# AI log

I used Claude (claude.ai) as a coding assistant for this assessment, in a single chat. I brought the brief and chose TypeScript for Part 1. I defined the calculation logic, the class names and the overall structure, including the main billing classes and the DRAFT -> FINALIZED -> VOIDED lifecycle. I then gave that design to Claude to implement and connect the pieces across the project.

I remained responsible for the technical decisions: checking the specification, defining the rounding and validation rules, reviewing the implementation, improving the tests and deciding how to handle ambiguous requirements. Claude helped turn that design into code and supporting documentation, but I directed the work and kept control of the final result.

## What I asked

1. I asked Claude to build the project with me.
2. I chose TypeScript for Part 1 and asked Claude to examine the specification and identify gaps in the design.
3. I supplied the remaining Part 1 requirements: rounding, flat-fee discounts, voided numbers, invoice-year numbering and the line target. I defined the intended calculation and structure, and Claude implemented the module while I reviewed and corrected it.
4. I supplied the Part 2 code for review. Claude ran examples and identified problems; I used those findings to define the corrected behavior.
5. I asked Claude to draft the AI log and supporting write-up for the coding task.
6. I reviewed the submission requirements and directed Claude to produce the corrected Python example, testing guide and updated documentation.



## What I kept, changed, dropped and added

| | What | Why |
|---|---|---|
| Kept | The class structure and suitable defaults | The classes separate money, matters, time entries, invoices and ledger responsibilities. |
| Kept | 11 of the 12 suggested specification defaults after review | The kept defaults follow the spec's rules. |
| Changed | Rounding went from "sum, then round once" to "round each line, then sum" | I chose line-level rounding so printed lines add up to the subtotal. A test covers it: two $333.35 entries give $66.68, not $66.67. |
| Changed | "Reject finalizing an empty invoice" became "reject creating one" | An empty invoice never needs to exist, and failing earlier is clearer. |
| Dropped | Snapshotting rates when an invoice is finalized | Rates and entries are immutable, so the figures cannot change and the snapshot did nothing. |
| Added | Discarding a draft, flat-fee-billed once, a 1,440-minute cap per entry, mutation checks and the corrected Python for Part 2 | Drafts would lock their entries forever without a discard. I also made the remaining edge cases explicit and testable. |

## Where the AI got things wrong

1. **Rounding.** The first proposal rounded the sum, so the lines on an invoice would not add up. Claude reversed this while writing the code. I identified this problem and specified line-level rounding.
2. **A weak test.** The "many small entries" test expected $0 because every line rounds to zero, so it said nothing about floating-point safety. I replaced it with 1,000 entries at $120 that must total exactly $12,000.00.
3. **A demo that did not fail.** The first half-cent example for Part 2 ($25 less 0.1%) gave the correct answer. Searching many discounts against exact `Decimal` rounding found a real failure: $25.00 less 0.06% gives 24.98 but should be 24.99.
4. **A compile error.** The first `index.ts` re-exported types without `export type`, and the type-check caught it.
5. **Something missed.** The first design had no way to discard a draft invoice.
6. **Unspecified assumptions.** The 1,440-minute cap and allowing future dates were not stated by the spec. I kept them visible as explicit design decisions in the README rather than presenting them as requirements.

## How it was checked

I ran the type-check and tests and reviewed the results in `TEST_RESULTS.md`. Claude's environment had no network, so it used a stand-in for Vitest for some checks; I recorded the real `npm test` run separately. Claude and I used mutation checks to deliberately break the implementation nine ways (seven in TypeScript, two in Python), with every one required to make at least one test fail. For Part 2, I assessed the AI-written code against the specification and verified the corrected Python implementation with 19 passing tests.

## What AI was good and weak at

Claude was useful for listing edge cases quickly, producing boilerplate and tests, and searching for a real rounding failure. It was weak on ambiguous rules: left alone, it guesses and cannot determine the firm's intent. Those decisions remained mine.
