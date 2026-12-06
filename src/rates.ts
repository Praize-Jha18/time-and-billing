import { BillingError } from "./errors";
import { Money } from "./money";

/** Hourly rate per role. Immutable: an override produces a new card. */
export class RateCard {
  private constructor(private readonly rates: ReadonlyMap<string, Money>) {}

  /** Any role set works, so adding a role is one more entry here (or a custom card). */
  static of(rates: Record<string, Money>): RateCard {
    return new RateCard(new Map(Object.entries(rates)));
  }

  static standard(): RateCard {
    return RateCard.of({
      Partner: Money.dollars(400),
      Associate: Money.dollars(250),
      Paralegal: Money.dollars(120),
    });
  }

  /** A matter overrides the rate for roles that already exist; it cannot invent a role. */
  withOverrides(overrides: Record<string, Money>): RateCard {
    const rates = new Map(this.rates);
    for (const [role, rate] of Object.entries(overrides)) {
      if (!rates.has(role)) throw new BillingError(`Cannot override the rate for unknown role "${role}"`);
      rates.set(role, rate);
    }
    return new RateCard(rates);
  }

  has(role: string): boolean {
    return this.rates.has(role);
  }

  rateFor(role: string): Money {
    const rate = this.rates.get(role);
    if (!rate) throw new BillingError(`No rate for unknown role "${role}"`);
    return rate;
  }
}
