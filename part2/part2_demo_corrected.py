"""Run: python3 part2_demo_corrected.py   Same scenarios as part2_demo.py, against the corrected code."""
from ai_code_corrected import BillingError, Invoice, Matter, TimeEntry

def show(label, value):
    print(f"{label:<58} -> {value}")

def try_it(label, fn):
    try:
        show(label, fn())
    except BillingError as e:
        show(label, f"BillingError: {e}")

def entry(m, **over):
    a = dict(person="P", role="Associate", date_worked="2026-03-02", minutes=60, description="x")
    a.update(over)
    return TimeEntry(m, **a)

smith, jones = Matter("Smith"), Matter("Jones")
a, b = Invoice(smith), Invoice(jones)
a.add(entry(smith, role="Partner"))
show("Jones's invoice total (Jones has no entries)", b.total())
for mins in (1, 2, 3, 9, 14):
    show(f"associate, {mins} min amount (spec: {-(-mins // 6)} tenths)", entry(smith, minutes=mins).amount())
m = Matter("M"); inv = Invoice(m, discount="0.06"); inv.add(entry(m, minutes=6))
show("$25.00 less 0.06% (exact 24.985 -> half-up 24.99)", inv.total())
try_it("discount=150% on $400", lambda: Invoice(m, discount=150))
try_it("-60 minutes", lambda: entry(m, minutes=-60))
try_it("role 'partner' (wrong case)", lambda: entry(m, role="partner"))
e = entry(smith); c = Invoice(smith); c.add(e)
try_it("same entry added twice", lambda: c.add(e))
try_it("entry from another matter on Smith's invoice", lambda: c.add(entry(jones)))
