import { describe, it, expect } from "vitest";
import { BillingLedger, FlatFeeMatter, HourlyMatter, Money, RateCard, TimeEntry } from "../src";

const entry = (over: Partial<ConstructorParameters<typeof TimeEntry>[0]> = {}) => ({
  person: "Dana Finch",
  role: "Associate",
  date: "2026-03-02",
  minutes: 60,
  description: "Drafted motion",
  ...over,
});

describe("billable time (tenths of an hour, rounded up)", () => {
  const cases: [number, number][] = [[1, 1], [5, 1], [6, 1], [7, 2], [12, 2], [13, 3], [54, 9], [55, 10], [60, 10], [61, 11]];
  for (const [minutes, tenths] of cases) {
    it(`${minutes} minutes bills ${tenths} tenths`, () => {
      expect(new TimeEntry(entry({ minutes })).billableTenths).toBe(tenths);
    });
  }
});

describe("TimeEntry validation", () => {
  const bad: [string, object][] = [
    ["zero minutes", { minutes: 0 }],
    ["negative minutes", { minutes: -5 }],
    ["fractional minutes", { minutes: 7.5 }],
    ["NaN minutes", { minutes: NaN }],
    ["more than a day", { minutes: 1441 }],
    ["empty description", { description: "" }],
    ["whitespace-only description", { description: "   " }],
    ["201-character description", { description: "x".repeat(201) }],
    ["impossible date", { date: "2026-02-30" }],
    ["wrongly formatted date", { date: "03/02/2026" }],
    ["empty person", { person: " " }],
  ];
  for (const [name, over] of bad) {
    it(`rejects ${name}`, () => {
      expect(() => new TimeEntry(entry(over))).toThrow();
    });
  }

  it("accepts a 200-character description and a full day", () => {
    expect(() => new TimeEntry(entry({ description: "x".repeat(200), minutes: 1440 }))).not.toThrow();
  });

  it("counts characters, not UTF-16 units, so 200 emoji are allowed", () => {
    expect(() => new TimeEntry(entry({ description: "😀".repeat(200) }))).not.toThrow();
  });

  it("is immutable", () => {
    const e = new TimeEntry(entry());
    expect(() => {
      (e as { minutes: number }).minutes = 1;
    }).toThrow();
  });

  it("rejects a role the matter has no rate for", () => {
    expect(() => new HourlyMatter("Smith").record(entry({ role: "Intern" }))).toThrow(/Unknown role/);
  });
});

describe("hourly billing", () => {
  it("bills each role at its standard rate", () => {
    const m = new HourlyMatter("Smith");
    const partner = m.record(entry({ role: "Partner", minutes: 60 }));
    const associate = m.record(entry({ role: "Associate", minutes: 7 })); // 0.2h
    const paralegal = m.record(entry({ role: "Paralegal", minutes: 1 })); // 0.1h
    const inv = new BillingLedger().createInvoice(m, [partner, associate, paralegal]);
    expect(inv.lines.map((l) => l.amount.cents)).toEqual([40000, 5000, 1200]);
    expect(inv.subtotal.cents).toBe(46200);
  });

  it("lets a matter override a role's rate without touching other roles", () => {
    const m = new HourlyMatter("Smith", RateCard.standard().withOverrides({ Associate: Money.dollars(300) }));
    const a = m.record(entry({ role: "Associate", minutes: 60 }));
    const p = m.record(entry({ role: "Partner", minutes: 60 }));
    expect(new BillingLedger().createInvoice(m, [a, p]).subtotal.cents).toBe(70000);
  });

  it("cannot override a role that does not exist", () => {
    expect(() => RateCard.standard().withOverrides({ Intern: Money.dollars(10) })).toThrow();
  });

  it("rounds half a cent up, and less than half down", () => {
    const at = (cents: number) => {
      const m = new HourlyMatter("Smith", RateCard.of({ Associate: Money.cents(cents) }));
      return new BillingLedger().createInvoice(m, [m.record(entry({ minutes: 6 }))]).subtotal.cents;
    };
    expect(at(33335)).toBe(3334); // 3333.5 cents
    expect(at(33334)).toBe(3333); // 3333.4 cents
  });

  it("rounds per line, so printed lines always sum to the subtotal", () => {
    const m = new HourlyMatter("Smith", RateCard.of({ Associate: Money.cents(33335) }));
    const inv = new BillingLedger().createInvoice(m, [m.record(entry({ minutes: 6 })), m.record(entry({ minutes: 6 }))]);
    expect(inv.lines.map((l) => l.amount.cents)).toEqual([3334, 3334]);
    expect(inv.subtotal.cents).toBe(6668); // rounding only the sum would give 6667
  });

  it("adds up exactly across many entries (money is integer cents)", () => {
    const m = new HourlyMatter("Smith", RateCard.of({ Associate: Money.dollars(120) }));
    const entries = Array.from({ length: 1000 }, () => m.record(entry({ minutes: 6 })));
    expect(new BillingLedger().createInvoice(m, entries).subtotal.toString()).toBe("$12000.00");
  });
});

describe("flat fee billing", () => {
  const setup = (discount = 0) => {
    const m = new FlatFeeMatter("Estate plan", Money.dollars(1000));
    const entries = [m.record(entry({ minutes: 600 })), m.record(entry({ minutes: 600 }))];
    return { m, entries, inv: new BillingLedger().createInvoice(m, entries, discount) };
  };

  it("bills the fee, not the hours, but still lists the entries", () => {
    const { inv } = setup();
    expect(inv.subtotal.cents).toBe(100000);
    expect(inv.lines).toHaveLength(2);
  });

  it("applies the discount to the flat fee", () => {
    const { inv } = setup(10);
    expect(inv.total.cents).toBe(90000);
    expect(inv.discount.cents).toBe(10000);
  });

  it("bills the fee only once while an invoice for it is active", () => {
    const m = new FlatFeeMatter("Estate plan", Money.dollars(1000));
    const [a, b] = [m.record(entry()), m.record(entry())];
    const ledger = new BillingLedger();
    const first = ledger.createInvoice(m, [a]);
    expect(() => ledger.createInvoice(m, [b])).toThrow(/already on an active invoice/);
    ledger.finalize(first, "2026-03-05");
    ledger.void(first);
    expect(() => ledger.createInvoice(m, [b])).not.toThrow();
  });
});

describe("discount", () => {
  const invoiceWith = (discount: number, fee = Money.cents(1005)) => {
    const m = new FlatFeeMatter("Matter", fee);
    return new BillingLedger().createInvoice(m, [m.record(entry())], discount);
  };

  it("rounds the discounted total half up to the cent", () => {
    expect(invoiceWith(50).total.cents).toBe(503); // 502.5 -> 503
    expect(invoiceWith(50).discount.cents).toBe(502);
  });

  it("allows both ends of 0 to 100", () => {
    expect(invoiceWith(0).total.cents).toBe(1005);
    expect(invoiceWith(100).total.cents).toBe(0);
  });

  it("allows up to two decimals", () => {
    expect(invoiceWith(12.5, Money.dollars(1000)).total.cents).toBe(87500);
    expect(invoiceWith(0.07, Money.dollars(1000)).total.cents).toBe(99930);
  });

  for (const bad of [-1, 100.01, 101, NaN, Infinity, 12.345]) {
    it(`rejects ${bad}`, () => {
      expect(() => invoiceWith(bad)).toThrow(/Discount/);
    });
  }
});

describe("invoice rules", () => {
  it("rejects an empty invoice, a duplicate entry and another matter's entry", () => {
    const m = new HourlyMatter("A");
    const other = new HourlyMatter("B");
    const e = m.record(entry());
    const foreign = other.record(entry());
    const ledger = new BillingLedger();
    expect(() => ledger.createInvoice(m, [])).toThrow(/at least one/);
    expect(() => ledger.createInvoice(m, [e, e])).toThrow(/twice/);
    expect(() => ledger.createInvoice(m, [foreign])).toThrow(/own matter/);
  });

  it("cannot be edited once created", () => {
    const m = new HourlyMatter("A");
    const e = m.record(entry());
    const inv = new BillingLedger().createInvoice(m, [e]);
    expect(() => (inv.entries as TimeEntry[]).push(m.record(entry()))).toThrow();
  });

  it("lets an entry sit on only one active invoice, drafts included", () => {
    const m = new HourlyMatter("A");
    const e = m.record(entry());
    const ledger = new BillingLedger();
    const draft = ledger.createInvoice(m, [e]);
    expect(() => ledger.createInvoice(m, [e])).toThrow(/already on an active invoice/);
    ledger.discard(draft);
    expect(() => ledger.createInvoice(m, [e])).not.toThrow();
  });
});

describe("lifecycle and numbering", () => {
  const draftFor = (ledger: BillingLedger, m = new HourlyMatter("A")) => ledger.createInvoice(m, [m.record(entry())]);

  it("numbers invoices in sequence within a year", () => {
    const ledger = new BillingLedger();
    expect(ledger.finalize(draftFor(ledger), "2026-03-05")).toBe("INV-2026-0001");
    expect(ledger.finalize(draftFor(ledger), "2026-03-06")).toBe("INV-2026-0002");
  });

  it("takes the year from the issue date and restarts the count each year", () => {
    const ledger = new BillingLedger();
    expect(ledger.finalize(draftFor(ledger), "2026-12-31")).toBe("INV-2026-0001");
    expect(ledger.finalize(draftFor(ledger), "2027-01-01")).toBe("INV-2027-0001");
    expect(ledger.finalize(draftFor(ledger), "2027-01-02")).toBe("INV-2027-0002");
  });

  it("does not number a draft until it is finalized, and discarding skips nothing", () => {
    const ledger = new BillingLedger();
    ledger.discard(draftFor(ledger));
    expect(ledger.finalize(draftFor(ledger), "2026-03-05")).toBe("INV-2026-0001");
  });

  it("finalizes only drafts, and a failed finalize does not use up a number", () => {
    const ledger = new BillingLedger();
    const inv = draftFor(ledger);
    ledger.finalize(inv, "2026-03-05");
    expect(() => ledger.finalize(inv, "2026-03-05")).toThrow(/draft/);
    expect(ledger.finalize(draftFor(ledger), "2026-03-05")).toBe("INV-2026-0002");
  });

  it("rejects a bad issue date", () => {
    const ledger = new BillingLedger();
    expect(() => ledger.finalize(draftFor(ledger), "2026-02-30")).toThrow(/Issue date/);
  });

  it("voids only finalized invoices", () => {
    const ledger = new BillingLedger();
    const inv = draftFor(ledger);
    expect(() => ledger.void(inv)).toThrow(/finalized/);
    ledger.finalize(inv, "2026-03-05");
    ledger.void(inv);
    expect(inv.status).toBe("VOIDED");
    expect(() => ledger.void(inv)).toThrow();
    expect(() => ledger.finalize(inv, "2026-03-06")).toThrow(/draft/);
  });

  it("frees entries when voided, keeps the voided number, and never reuses it", () => {
    const ledger = new BillingLedger();
    const m = new HourlyMatter("A");
    const e = m.record(entry());
    const first = ledger.createInvoice(m, [e]);
    ledger.finalize(first, "2026-03-05");
    expect(ledger.isBilled(e)).toBe(true);
    ledger.void(first);
    expect(ledger.isBilled(e)).toBe(false);
    expect(first.number).toBe("INV-2026-0001");
    const second = ledger.createInvoice(m, [e]);
    expect(ledger.finalize(second, "2026-03-07")).toBe("INV-2026-0002");
  });

  it("keeps a voided invoice's figures readable", () => {
    const ledger = new BillingLedger();
    const m = new HourlyMatter("A");
    const inv = ledger.createInvoice(m, [m.record(entry({ minutes: 60 }))]);
    ledger.finalize(inv, "2026-03-05");
    ledger.void(inv);
    expect(inv.total.cents).toBe(25000);
  });

  it("refuses an invoice from a different ledger", () => {
    const a = new BillingLedger();
    const inv = draftFor(a);
    expect(() => new BillingLedger().finalize(inv, "2026-03-05")).toThrow(/does not belong/);
  });
});
