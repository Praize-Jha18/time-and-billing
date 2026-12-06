import { BillingError } from "./errors";
import { Money } from "./money";
import { Matter } from "./matter";
import { TimeEntry } from "./time-entry";

export type InvoiceStatus = "DRAFT" | "FINALIZED" | "VOIDED";

function toBasisPoints(percent: number): number {
  const basisPoints = Math.round(percent * 100);
  if (!Number.isFinite(percent) || percent < 0 || percent > 100 || Math.abs(basisPoints - percent * 100) > 1e-9) {
    throw new BillingError(`Discount must be between 0 and 100 with at most 2 decimal places, got ${percent}`);
  }
  return basisPoints;
}

/** One matter's entries, a discount, and a lifecycle: DRAFT -> FINALIZED -> VOIDED. Its entries never change. */
export class Invoice {
  readonly entries: readonly TimeEntry[];
  private readonly discountBasisPoints: number;
  private _status: InvoiceStatus = "DRAFT";
  private _number: string | null = null;

  constructor(readonly matter: Matter, entries: readonly TimeEntry[], discountPercent = 0) {
    if (entries.length === 0) throw new BillingError("An invoice needs at least one time entry");
    if (new Set(entries).size !== entries.length) throw new BillingError("The same time entry is listed twice");
    if (!entries.every((e) => matter.owns(e))) {
      throw new BillingError(`An invoice can only include entries from its own matter ("${matter.name}")`);
    }
    this.entries = Object.freeze([...entries]);
    this.discountBasisPoints = toBasisPoints(discountPercent);
  }

  get status(): InvoiceStatus {
    return this._status;
  }

  /** Null until finalized. Kept after voiding, so a voided number is never reused. */
  get number(): string | null {
    return this._number;
  }

  /** Draft and finalized invoices hold their entries; voided ones release them. */
  get isActive(): boolean {
    return this._status !== "VOIDED";
  }

  get lines(): { entry: TimeEntry; amount: Money }[] {
    const { amounts } = this.matter.bill(this.entries);
    return this.entries.map((entry, i) => ({ entry, amount: amounts[i] }));
  }

  get subtotal(): Money {
    return this.matter.bill(this.entries).subtotal;
  }

  /** The total is the figure rounded to the cent (half up); the discount is whatever was taken off. */
  get total(): Money {
    return Money.roundHalfUp(this.subtotal.cents * (10_000 - this.discountBasisPoints), 10_000);
  }

  get discount(): Money {
    return this.subtotal.minus(this.total);
  }

  /** Normally called through BillingLedger.finalize, which issues the number. */
  finalize(number: string): void {
    if (this._status !== "DRAFT") throw new BillingError(`Only a draft invoice can be finalized (this one is ${this._status})`);
    this._number = number;
    this._status = "FINALIZED";
  }

  void(): void {
    if (this._status !== "FINALIZED") throw new BillingError(`Only a finalized invoice can be voided (this one is ${this._status})`);
    this._status = "VOIDED";
  }
}
