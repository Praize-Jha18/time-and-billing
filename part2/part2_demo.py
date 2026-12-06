"""Run: python3 part2_demo.py   (needs ai_code.py next to it, containing the AI's code unchanged)"""
from ai_code import TimeEntry, Invoice

def show(label, value):
    print(f"{label:<58} -> {value!r}")

# 1. Invoices share ONE list (class attribute), so clients' work leaks across invoices
smith = Invoice(); jones = Invoice()
smith.add(TimeEntry("Smith", "partner", 60, "Smith hearing"))
show("Jones's invoice total (Jones has no entries!)", jones.total())

# 2. Billable time is rounded to the NEAREST tenth, not UP
for m in (1, 2, 3, 9, 14):
    show(f"associate, {m} min amount (spec: {-(-m // 6)} tenths)", TimeEntry("M", "associate", m, "x").amount())

# 3. Float money and Python's round(): a half-cent case
inv = Invoice(discount=0.06)         # 0.06% off
Invoice.entries = []                 # reset the shared list from demo 1
inv.add(TimeEntry("M", "associate", 6, "x"))   # 0.1h * $250 = $25.00, discount 2.5 cents
show("$25.00 less 0.06% (exact 24.985 -> spec half-up: 24.99)", inv.total())

# 4. No validation
Invoice.entries = []
bad = Invoice(discount=150); bad.add(TimeEntry("M", "partner", 60, "x"))
show("discount=150% on $400 total", bad.total())
Invoice.entries = []
neg = Invoice(); neg.add(TimeEntry("M", "partner", -60, "x"))
show("-60 minutes total", neg.total())
try:
    TimeEntry("M", "Partner", 60, "x").amount()
except Exception as e:
    show("role 'Partner' (capital P)", f"{type(e).__name__}: {e}")

# 5. Same entry billed twice; mixed matters on one invoice
Invoice.entries = []
e = TimeEntry("Smith", "partner", 60, "x"); other = TimeEntry("Jones", "partner", 60, "y")
dbl = Invoice(); dbl.add(e); dbl.add(e); dbl.add(other)
show("same entry twice + a different matter, one invoice", dbl.total())
