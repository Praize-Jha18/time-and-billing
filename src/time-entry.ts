import { BillingError } from "./errors";

export const MAX_DESCRIPTION_LENGTH = 200;
export const MAX_MINUTES_PER_ENTRY = 24 * 60;

/** Throws unless `value` is a real calendar date written YYYY-MM-DD. */
export function assertIsoDate(value: string, label: string): void {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    const [year, month, day] = match.slice(1).map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day) return;
  }
  throw new BillingError(`${label} must be a real date formatted YYYY-MM-DD, got "${value}"`);
}

export interface TimeEntryInput {
  person: string;
  role: string;
  date: string;
  minutes: number;
  description: string;
}

export class TimeEntry {
  readonly person: string;
  readonly role: string;
  readonly date: string;
  readonly minutes: number;
  readonly description: string;

  constructor(input: TimeEntryInput) {
    this.person = input.person.trim();
    this.role = input.role.trim();
    this.description = input.description.trim();
    this.date = input.date;
    this.minutes = input.minutes;

    if (!this.person) throw new BillingError("Person name is required");
    if (!this.role) throw new BillingError("Role is required");
    assertIsoDate(this.date, "Entry date");
    if (!Number.isInteger(this.minutes) || this.minutes <= 0) {
      throw new BillingError(`Minutes must be a whole number greater than 0, got ${this.minutes}`);
    }
    if (this.minutes > MAX_MINUTES_PER_ENTRY) {
      throw new BillingError(`Minutes cannot exceed ${MAX_MINUTES_PER_ENTRY} (one day) for a single entry`);
    }
    const length = [...this.description].length; // count all characters, not UTF-16 units
    if (length === 0) throw new BillingError("Description is required");
    if (length > MAX_DESCRIPTION_LENGTH) {
      throw new BillingError(`Description may be at most ${MAX_DESCRIPTION_LENGTH} characters, got ${length}`);
    }
    Object.freeze(this);
  }

  /** Billed time in tenths of an hour: 6-minute increments, always rounded up. */
  get billableTenths(): number {
    return Math.ceil(this.minutes / 6);
  }
}
