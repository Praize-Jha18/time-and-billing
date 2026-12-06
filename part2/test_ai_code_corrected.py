import unittest
from decimal import Decimal

from ai_code_corrected import BillingError, Invoice, Matter, TimeEntry


def entry(matter, **over):
    args = dict(person="Dana Finch", role="Associate", date_worked="2026-03-02", minutes=60, description="Drafted motion")
    args.update(over)
    return TimeEntry(matter, **args)


class OriginalBugsAreFixed(unittest.TestCase):
    def test_invoices_do_not_share_entries(self):  # problem 1
        smith, jones = Matter("Smith"), Matter("Jones")
        a, b = Invoice(smith), Invoice(jones)
        a.add(entry(smith, role="Partner"))
        self.assertEqual(b.total(), Decimal("0.00"))
        self.assertEqual(len(b.entries), 0)

    def test_time_rounds_up_to_tenths(self):  # problem 2
        m = Matter("Smith")
        got = {mins: entry(m, minutes=mins).billable_tenths() for mins in (1, 2, 5, 6, 7, 9, 12, 13, 60, 61)}
        self.assertEqual(got, {1: 1, 2: 1, 5: 1, 6: 1, 7: 2, 9: 2, 12: 2, 13: 3, 60: 10, 61: 11})

    def test_short_entries_are_not_free(self):  # the AI's code billed $0 for 1-2 minutes
        self.assertEqual(entry(Matter("Smith"), minutes=1).amount(), Decimal("25.00"))

    def test_nine_minutes_bills_two_tenths(self):  # AI code: round(0.15, 1) == 0.1
        self.assertEqual(entry(Matter("Smith"), minutes=9).amount(), Decimal("50.00"))

    def test_half_cent_rounds_up(self):  # problem 6: AI code returned 24.98
        m = Matter("Smith")
        inv = Invoice(m, discount="0.06")
        inv.add(entry(m, minutes=6))  # $25.00
        self.assertEqual(inv.total(), Decimal("24.99"))  # 24.985 -> half up

    def test_money_is_exact_decimal(self):
        m = Matter("Smith")
        inv = Invoice(m)
        for _ in range(1000):
            inv.add(entry(m, role="Paralegal", minutes=6))
        self.assertEqual(inv.total(), Decimal("12000.00"))

    def test_same_entry_cannot_be_billed_twice(self):  # problem 5
        m = Matter("Smith")
        e = entry(m)
        first, second = Invoice(m), Invoice(m)
        first.add(e)
        with self.assertRaises(BillingError):
            first.add(e)
        with self.assertRaises(BillingError):
            second.add(e)

    def test_invoice_holds_one_matter_only(self):  # problem 3
        smith, jones = Matter("Smith"), Matter("Jones")
        with self.assertRaises(BillingError):
            Invoice(smith).add(entry(jones))


class MatterBilling(unittest.TestCase):
    def test_flat_fee_bills_the_fee_not_the_hours(self):
        m = Matter("Estate plan", flat_fee=1000)
        inv = Invoice(m, discount=10)
        inv.add(entry(m, minutes=600))
        self.assertEqual(inv.subtotal(), Decimal("1000"))
        self.assertEqual(inv.total(), Decimal("900.00"))

    def test_rate_override_for_one_role(self):
        m = Matter("Smith", rate_overrides={"Associate": 300})
        self.assertEqual(entry(m, minutes=60).amount(), Decimal("300.00"))
        self.assertEqual(entry(m, role="Partner", minutes=60).amount(), Decimal("400.00"))

    def test_cannot_override_unknown_role(self):
        with self.assertRaises(BillingError):
            Matter("Smith", rate_overrides={"Intern": 10})

    def test_rounding_is_per_line_so_lines_sum_to_subtotal(self):
        m = Matter("Smith", rate_overrides={"Associate": Decimal("333.35")})
        inv = Invoice(m)
        inv.add(entry(m, minutes=6))
        inv.add(entry(m, minutes=6))
        self.assertEqual([e.amount() for e in inv.entries], [Decimal("33.34"), Decimal("33.34")])
        self.assertEqual(inv.subtotal(), Decimal("66.68"))


class Validation(unittest.TestCase):
    def setUp(self):
        self.m = Matter("Smith")

    def test_bad_entries_are_rejected_with_clear_errors(self):  # problem 7
        bad = [
            dict(minutes=0), dict(minutes=-60), dict(minutes=7.5), dict(minutes=True), dict(minutes=1441),
            dict(description=""), dict(description="   "), dict(description="x" * 201),
            dict(role="Partner "), dict(role="partner"), dict(role="Intern"),
            dict(date_worked="2026-02-30"), dict(date_worked="03/02/2026"), dict(person=" "),
        ]
        for over in bad:
            with self.subTest(over=over), self.assertRaises(BillingError):
                entry(self.m, **over)

    def test_boundaries_are_accepted(self):
        entry(self.m, description="x" * 200, minutes=1440)

    def test_discount_must_be_0_to_100_with_two_decimals(self):
        for bad in (-1, 100.01, 101, 150, "abc", float("nan"), float("inf"), 12.345, True):
            with self.subTest(discount=bad), self.assertRaises(BillingError):
                Invoice(self.m, discount=bad)
        for ok in (0, 100, 12.5, "0.06"):
            Invoice(self.m, discount=ok)

    def test_hundred_percent_discount_is_free(self):
        inv = Invoice(self.m, discount=100)
        inv.add(entry(self.m))
        self.assertEqual(inv.total(), Decimal("0.00"))


class Lifecycle(unittest.TestCase):
    def test_finalized_invoice_cannot_change(self):  # problem 4
        m = Matter("Smith")
        inv = Invoice(m)
        inv.add(entry(m))
        inv.finalize()
        with self.assertRaises(BillingError):
            inv.add(entry(m))
        with self.assertRaises(BillingError):
            inv.finalize()

    def test_cannot_finalize_empty_invoice(self):
        with self.assertRaises(BillingError):
            Invoice(Matter("Smith")).finalize()

    def test_void_only_after_finalize_and_frees_entries(self):
        m = Matter("Smith")
        e = entry(m)
        first = Invoice(m)
        first.add(e)
        with self.assertRaises(BillingError):
            first.void()
        first.finalize()
        first.void()
        second = Invoice(m)
        second.add(e)  # allowed again
        self.assertIs(e.invoice, second)


if __name__ == "__main__":
    unittest.main()
