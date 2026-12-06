import { BillingError } from "./errors";
import { Invoice } from "./invoice";
import { Matter } from "./matter";
import { TimeEntry, assertIsoDate } from "./time-entry";

/** Tracks every invoice, so it can enforce rules that span invoices: one active invoice per entry, and invoice numbering. */
export class BillingLedger {
  private invoices: Invoice[] = [];
  private readonly lastSequenceByYear = new Map<number, number>();

  createInvoice(matter: Matter, entries: readonly TimeEntry[], discountPercent = 0): Invoice {
    const invoice = new Invoice(matter, entries, discountPercent);
    const alreadyBilled = entries.find((e) => this.isBilled(e));
    if (alreadyBilled) {
      throw new BillingError(`Time entry "${alreadyBilled.description}" is already on an active invoice`);
    }
    matter.assertBillable(this.invoices.filter((i) => i.isActive && i.matter === matter).length);
    this.invoices.push(invoice);
    return invoice;
  }

  isBilled(entry: TimeEntry): boolean {
    return this.invoices.some((i) => i.isActive && i.entries.includes(entry));
  }

  /**
   * Issues the next number for the year of `issueDate` (YYYY-MM-DD, the firm's local calendar date).
   * The year comes from the date the invoice is issued, never from the entry dates or the system clock.
   */
  finalize(invoice: Invoice, issueDate: string): string {
    this.assertKnown(invoice);
    assertIsoDate(issueDate, "Issue date");
    const year = Number(issueDate.slice(0, 4));
    const sequence = (this.lastSequenceByYear.get(year) ?? 0) + 1;
    const number = `INV-${year}-${String(sequence).padStart(4, "0")}`;
    invoice.finalize(number); // throws if not a draft, before the counter moves
    this.lastSequenceByYear.set(year, sequence);
    return number;
  }

  void(invoice: Invoice): void {
    this.assertKnown(invoice);
    invoice.void();
  }

  /** Drops a draft that was never finalized. It never held a number, so nothing is skipped. */
  discard(invoice: Invoice): void {
    this.assertKnown(invoice);
    if (invoice.status !== "DRAFT") throw new BillingError("Only a draft invoice can be discarded; void a finalized one instead");
    this.invoices = this.invoices.filter((i) => i !== invoice);
  }

  private assertKnown(invoice: Invoice): void {
    if (!this.invoices.includes(invoice)) throw new BillingError("That invoice does not belong to this ledger");
  }
}
