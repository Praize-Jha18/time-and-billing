import { BillingError } from "./errors";

/** An immutable US-dollar amount stored as whole cents, so money never touches floating point. */
export class Money {
  static readonly ZERO = new Money(0);

  private constructor(readonly cents: number) {}

  static cents(cents: number): Money {
    if (!Number.isSafeInteger(cents) || cents < 0) {
      throw new BillingError(`Money must be a non-negative whole number of cents, got ${cents}`);
    }
    return new Money(cents);
  }

  /** Whole dollars only; use Money.cents for anything with a fractional part. */
  static dollars(dollars: number): Money {
    if (!Number.isInteger(dollars)) {
      throw new BillingError(`Money.dollars takes whole dollars, got ${dollars}`);
    }
    return Money.cents(dollars * 100);
  }

  /** numerator / denominator cents, rounded to the nearest cent with halves rounded up (integer maths only). */
  static roundHalfUp(numerator: number, denominator: number): Money {
    const scaled = 2 * numerator + denominator;
    const step = 2 * denominator;
    return Money.cents((scaled - (scaled % step)) / step);
  }

  plus(other: Money): Money {
    return Money.cents(this.cents + other.cents);
  }

  minus(other: Money): Money {
    return Money.cents(this.cents - other.cents);
  }

  toString(): string {
    return `$${Math.floor(this.cents / 100)}.${String(this.cents % 100).padStart(2, "0")}`;
  }
}
