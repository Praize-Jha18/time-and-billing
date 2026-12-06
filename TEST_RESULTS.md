# Test results

## Captured in Claude's sandbox (Node v22.23.5, Python 3.12.3)

**Python (Part 2 corrected code): real run of the standard library `unittest`.**

```
$ python3 -m unittest discover -s part2 -v
test_cannot_finalize_empty_invoice (test_ai_code_corrected.Lifecycle.test_cannot_finalize_empty_invoice) ... ok
test_finalized_invoice_cannot_change (test_ai_code_corrected.Lifecycle.test_finalized_invoice_cannot_change) ... ok
test_void_only_after_finalize_and_frees_entries (test_ai_code_corrected.Lifecycle.test_void_only_after_finalize_and_frees_entries) ... ok
test_cannot_override_unknown_role (test_ai_code_corrected.MatterBilling.test_cannot_override_unknown_role) ... ok
test_flat_fee_bills_the_fee_not_the_hours (test_ai_code_corrected.MatterBilling.test_flat_fee_bills_the_fee_not_the_hours) ... ok
test_rate_override_for_one_role (test_ai_code_corrected.MatterBilling.test_rate_override_for_one_role) ... ok
test_rounding_is_per_line_so_lines_sum_to_subtotal (test_ai_code_corrected.MatterBilling.test_rounding_is_per_line_so_lines_sum_to_subtotal) ... ok
test_half_cent_rounds_up (test_ai_code_corrected.OriginalBugsAreFixed.test_half_cent_rounds_up) ... ok
test_invoice_holds_one_matter_only (test_ai_code_corrected.OriginalBugsAreFixed.test_invoice_holds_one_matter_only) ... ok
test_invoices_do_not_share_entries (test_ai_code_corrected.OriginalBugsAreFixed.test_invoices_do_not_share_entries) ... ok
test_money_is_exact_decimal (test_ai_code_corrected.OriginalBugsAreFixed.test_money_is_exact_decimal) ... ok
test_nine_minutes_bills_two_tenths (test_ai_code_corrected.OriginalBugsAreFixed.test_nine_minutes_bills_two_tenths) ... ok
test_same_entry_cannot_be_billed_twice (test_ai_code_corrected.OriginalBugsAreFixed.test_same_entry_cannot_be_billed_twice) ... ok
test_short_entries_are_not_free (test_ai_code_corrected.OriginalBugsAreFixed.test_short_entries_are_not_free) ... ok
test_time_rounds_up_to_tenths (test_ai_code_corrected.OriginalBugsAreFixed.test_time_rounds_up_to_tenths) ... ok
test_bad_entries_are_rejected_with_clear_errors (test_ai_code_corrected.Validation.test_bad_entries_are_rejected_with_clear_errors) ... ok
test_boundaries_are_accepted (test_ai_code_corrected.Validation.test_boundaries_are_accepted) ... ok
test_discount_must_be_0_to_100_with_two_decimals (test_ai_code_corrected.Validation.test_discount_must_be_0_to_100_with_two_decimals) ... ok
test_hundred_percent_discount_is_free (test_ai_code_corrected.Validation.test_hundred_percent_discount_is_free) ... ok

----------------------------------------------------------------------
Ran 19 tests in 0.005s

OK
```

**TypeScript (Part 1): 55 tests.** The sandbox has no network, so `vitest` could not be installed. The same test file was run with a stand-in for `describe/it/expect` built on Node's test runner, so this is *not* a real `npm test` run.

```
$ tsx --test tests/billing.test.ts   (stand-in runner)
# tests 55
# suites 7
# pass 55
# fail 0
# cancelled 0
# skipped 0
```

Type-check of `src/`: no errors.

**Mutation checks** (code broken on purpose; the tests must fail):

| Broken on purpose | Failing tests |
|---|---|
| Time rounded to nearest tenth instead of up | 6 |
| Cent rounding changed from half-up to floor | 3 |
| Voided invoices still hold their entries | 1 |
| Invoice counter never advances | 4 |
| Sum-then-round instead of round per line | 1 |
| Voided invoice still counts as active | 2 |
| Flat fee billable repeatedly | 1 |
| Python: round time to nearest instead of up | 2 |
| Python: skip the "already on an active invoice" check | 1 |

## My own run (paste the output of `npm test` from my machine here)

 ✓ tests/billing.test.ts (55 tests) 24ms
   ✓ billable time (tenths of an hour, rounded up) > 1 minutes bills 1 tenths 2ms
   ✓ billable time (tenths of an hour, rounded up) > 5 minutes bills 1 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 6 minutes bills 1 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 7 minutes bills 2 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 12 minutes bills 2 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 13 minutes bills 3 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 54 minutes bills 9 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 55 minutes bills 10 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 60 minutes bills 10 tenths 0ms
   ✓ billable time (tenths of an hour, rounded up) > 61 minutes bills 11 tenths 0ms
   ✓ TimeEntry validation > rejects zero minutes 1ms
   ✓ TimeEntry validation > rejects negative minutes 0ms
   ✓ TimeEntry validation > rejects fractional minutes 0ms
   ✓ TimeEntry validation > rejects NaN minutes 0ms
   ✓ TimeEntry validation > rejects more than a day 0ms
   ✓ TimeEntry validation > rejects empty description 0ms
   ✓ TimeEntry validation > rejects whitespace-only description 0ms
   ✓ TimeEntry validation > rejects 201-character description 0ms
   ✓ TimeEntry validation > rejects impossible date 0ms
   ✓ TimeEntry validation > rejects wrongly formatted date 0ms
   ✓ TimeEntry validation > rejects empty person 0ms
   ✓ TimeEntry validation > accepts a 200-character description and a full day 0ms
   ✓ TimeEntry validation > counts characters, not UTF-16 units, so 200 emoji are allowed 0ms
   ✓ TimeEntry validation > is immutable 0ms
   ✓ TimeEntry validation > rejects a role the matter has no rate for 1ms
   ✓ hourly billing > bills each role at its standard rate 1ms
   ✓ hourly billing > lets a matter override a role's rate without touching other roles 0ms
   ✓ hourly billing > cannot override a role that does not exist 0ms
   ✓ hourly billing > rounds half a cent up, and less than half down 0ms
   ✓ hourly billing > rounds per line, so printed lines always sum to the subtotal 0ms
   ✓ hourly billing > adds up exactly across many entries (money is integer cents) 3ms
   ✓ flat fee billing > bills the fee, not the hours, but still lists the entries 1ms
   ✓ flat fee billing > applies the discount to the flat fee 0ms
   ✓ flat fee billing > bills the fee only once while an invoice for it is active 1ms
   ✓ discount > rounds the discounted total half up to the cent 0ms
   ✓ discount > allows both ends of 0 to 100 0ms
   ✓ discount > allows up to two decimals 0ms
   ✓ discount > rejects -1 0ms
   ✓ discount > rejects 100.01 0ms
   ✓ discount > rejects 101 0ms
   ✓ discount > rejects NaN 0ms
   ✓ discount > rejects Infinity 0ms
   ✓ discount > rejects 12.345 0ms
   ✓ invoice rules > rejects an empty invoice, a duplicate entry and another matter's entry 0ms
   ✓ invoice rules > cannot be edited once created 0ms
   ✓ invoice rules > lets an entry sit on only one active invoice, drafts included 0ms
   ✓ lifecycle and numbering > numbers invoices in sequence within a year 0ms
   ✓ lifecycle and numbering > takes the year from the issue date and restarts the count each year 0ms
   ✓ lifecycle and numbering > does not number a draft until it is finalized, and discarding skips nothing 0ms
   ✓ lifecycle and numbering > finalizes only drafts, and a failed finalize does not use up a number 0ms
   ✓ lifecycle and numbering > rejects a bad issue date 0ms
   ✓ lifecycle and numbering > voids only finalized invoices 0ms
   ✓ lifecycle and numbering > frees entries when voided, keeps the voided number, and never reuses it 0ms
   ✓ lifecycle and numbering > keeps a voided invoice's figures readable 0ms
   ✓ lifecycle and numbering > refuses an invoice from a different ledger 0ms

 Test Files  1 passed (1)
      Tests  55 passed (55)
   Start at  08:56:45
   Duration  672ms (transform 133ms, setup 0ms, collect 147ms, tests 24ms, environment 0ms, prepare 106ms)

