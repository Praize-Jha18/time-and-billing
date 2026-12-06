import { BillingError } from "./errors";
import { Money } from "./money";
import { RateCard } from "./rates";
import { TimeEntry, TimeEntryInput } from "./time-entry";

export interface Bill {
  /** Amount for each entry, in the same order as the entries passed in. */
  amounts: Money[];
  subtotal: Money;
}

/** A piece of client work. Owns its time entries; subclasses decide how those entries are billed. */
export abstract class Matter {
  private readonly _entries: TimeEntry[] = [];

  protected constructor(readonly name: string, protected readonly rates: RateCard) {
    if (!name.trim()) throw new BillingError("Matter name is required");
  }

  get entries(): readonly TimeEntry[] {
    return [...this._entries];
  }

  record(input: TimeEntryInput): TimeEntry {
    if (!this.rates.has(input.role.trim())) throw new BillingError(`Unknown role "${input.role}"`);
    const entry = new TimeEntry(input);
    this._entries.push(entry);
    return entry;
  }

  owns(entry: TimeEntry): boolean {
    return this._entries.includes(entry);
  }

  abstract bill(entries: readonly TimeEntry[]): Bill;

  /** Throws if the matter cannot take another invoice while `activeInvoiceCount` invoices are active. */
  abstract assertBillable(activeInvoiceCount: number): void;
}

/** Bills each entry at its role's rate. */
export class HourlyMatter extends Matter {
  constructor(name: string, rates: RateCard = RateCard.standard()) {
    super(name, rates);
  }

  bill(entries: readonly TimeEntry[]): Bill {
    // Round each line to the cent so the printed lines always add up to the subtotal.
    const amounts = entries.map((e) => Money.roundHalfUp(this.rates.rateFor(e.role).cents * e.billableTenths, 10));
    return { amounts, subtotal: amounts.reduce((sum, a) => sum.plus(a), Money.ZERO) };
  }

  assertBillable(): void {}
}

/** Records time but bills one fixed fee, once. */
export class FlatFeeMatter extends Matter {
  constructor(name: string, readonly fee: Money, rates: RateCard = RateCard.standard()) {
    super(name, rates);
  }

  bill(entries: readonly TimeEntry[]): Bill {
    return { amounts: entries.map(() => Money.ZERO), subtotal: this.fee };
  }

  assertBillable(activeInvoiceCount: number): void {
    if (activeInvoiceCount > 0) throw new BillingError(`The flat fee for "${this.name}" is already on an active invoice`);
  }
}
