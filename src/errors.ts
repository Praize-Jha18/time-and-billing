/** Every rule violation in this module is reported as a BillingError with a readable message. */
export class BillingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BillingError";
  }
}
