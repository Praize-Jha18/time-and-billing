"""Part 2: corrected version of the AI-written TimeEntry / Invoice (original: ai_code.py).

Fixes problems 1-3, 5-8 and 10 from PART2_REVIEW.md. Invoice numbering, voiding across a
ledger, "flat fee billed once" and per-role rate cards live in the TypeScript module (../src).
Money is Decimal, never float.
"""
import re
from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

RATES = {"Partner": Decimal(400), "Associate": Decimal(250), "Paralegal": Decimal(120)}
CENT = Decimal("0.01")


class BillingError(ValueError):
    """Every rule violation raises this, with a readable message."""


class Matter:
    def __init__(self, name, flat_fee=None, rate_overrides=None):
        if not isinstance(name, str) or not name.strip():
            raise BillingError("Matter name is required")
        self.name = name.strip()
        self.flat_fee = None if flat_fee is None else _money(flat_fee, "Flat fee")
        self.rates = dict(RATES)
        for role, rate in (rate_overrides or {}).items():
            if role not in RATES:
                raise BillingError(f"Cannot override the rate for unknown role {role!r}")
            self.rates[role] = _money(rate, "Rate")


class TimeEntry:
    def __init__(self, matter, person, role, date_worked, minutes, description):
        if not isinstance(person, str) or not person.strip():
            raise BillingError("Person name is required")
        if role not in matter.rates:
            raise BillingError(f"Unknown role {role!r}; expected one of {sorted(matter.rates)}")
        if not isinstance(date_worked, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date_worked):
            raise BillingError(f"Date must be YYYY-MM-DD, got {date_worked!r}")
        try:
            date.fromisoformat(date_worked)
        except ValueError:
            raise BillingError(f"Not a real date: {date_worked!r}") from None
        if isinstance(minutes, bool) or not isinstance(minutes, int) or not 0 < minutes <= 1440:
            raise BillingError(f"Minutes must be a whole number from 1 to 1440, got {minutes!r}")
        description = description.strip() if isinstance(description, str) else ""
        if not 1 <= len(description) <= 200:
            raise BillingError("Description is required and may be at most 200 characters")
        self.matter, self.person, self.role = matter, person.strip(), role
        self.date, self.minutes, self.description = date_worked, minutes, description
        self.invoice = None  # the invoice currently holding this entry, if any

    def billable_tenths(self):
        """6-minute increments, always rounded UP (any entry over 0 minutes bills at least 0.1h)."""
        return -(-self.minutes // 6)

    def amount(self):
        if self.matter.flat_fee is not None:
            return Decimal(0)  # flat-fee matters record time but bill the fee
        return (self.matter.rates[self.role] * self.billable_tenths() / 10).quantize(CENT, ROUND_HALF_UP)


class Invoice:
    """One matter, one list of entries per invoice instance. DRAFT -> FINALIZED -> VOIDED."""

    def __init__(self, matter, discount=0):
        self.matter = matter
        self.discount = _percent(discount)
        self.status = "DRAFT"
        self._entries = []

    @property
    def entries(self):
        return tuple(self._entries)

    def add(self, entry):
        if self.status != "DRAFT":
            raise BillingError(f"Cannot change an invoice that is {self.status}")
        if entry.matter is not self.matter:
            raise BillingError("An invoice can only hold entries from its own matter")
        if entry.invoice is not None and entry.invoice.status != "VOIDED":
            raise BillingError("That time entry is already on an active invoice")
        entry.invoice = self
        self._entries.append(entry)

    def subtotal(self):
        if self.matter.flat_fee is not None:
            return self.matter.flat_fee
        return sum((e.amount() for e in self._entries), Decimal(0))

    def total(self):
        """Discount applies to the subtotal; the total is rounded to the cent, halves up."""
        return (self.subtotal() * (100 - self.discount) / 100).quantize(CENT, ROUND_HALF_UP)

    def finalize(self):
        if self.status != "DRAFT":
            raise BillingError(f"Only a draft can be finalized (this one is {self.status})")
        if not self._entries:
            raise BillingError("Cannot finalize an invoice with no entries")
        self.status = "FINALIZED"

    def void(self):
        if self.status != "FINALIZED":
            raise BillingError(f"Only a finalized invoice can be voided (this one is {self.status})")
        self.status = "VOIDED"  # entries are now free to be billed again


def _money(value, label):
    amount = _decimal(value, label)
    if amount < 0 or amount != amount.quantize(CENT):
        raise BillingError(f"{label} must be non-negative with at most 2 decimals, got {value!r}")
    return amount


def _percent(value):
    percent = _decimal(value, "Discount")
    if not 0 <= percent <= 100 or percent != percent.quantize(CENT):
        raise BillingError(f"Discount must be 0 to 100 with at most 2 decimals, got {value!r}")
    return percent


def _decimal(value, label):
    if isinstance(value, bool):
        raise BillingError(f"{label} must be a number, got {value!r}")
    try:
        number = Decimal(str(value))
    except InvalidOperation:
        raise BillingError(f"{label} must be a number, got {value!r}") from None
    if not number.is_finite():
        raise BillingError(f"{label} must be a finite number, got {value!r}")
    return number
