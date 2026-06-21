import "server-only";

export type PaymentIntent = {
  status: "PAID" | "PENDING" | "FAILED";
  ref: string;
  method: string;
};

export interface PaymentProvider {
  /** Charge immediately (mock) or create an order to be confirmed (real gateway). */
  charge(amountMinor: number, meta: { description?: string; payerName?: string }): Promise<PaymentIntent>;
}

/** MOCK — auto-settles to PAID. The default until a real gateway is configured. */
const mockProvider: PaymentProvider = {
  async charge(amountMinor) {
    return {
      status: "PAID",
      ref: `mock_${Date.now().toString(36)}_${amountMinor}`,
      method: "MOCK",
    };
  },
};

/** RAZORPAY — stub; create order + verify webhook when keys are set. */
const razorpayProvider: PaymentProvider = {
  async charge(amountMinor, meta) {
    // TODO: razorpay.orders.create({...}) using RAZORPAY_KEY_ID/SECRET
    return mockProvider.charge(amountMinor, meta);
  },
};

const providers: Record<string, PaymentProvider> = {
  mock: mockProvider,
  razorpay: razorpayProvider,
};

export const payments: PaymentProvider =
  providers[(process.env.PAYMENTS_DRIVER || "mock").toLowerCase()] ?? mockProvider;
