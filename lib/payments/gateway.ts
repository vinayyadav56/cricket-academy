import crypto from "crypto";

// Payment gateway — Strategy pattern. Swap PAYMENT_GATEWAY (or PAYMENTS_DRIVER)
// env to switch providers with no business-logic change.

export type CreatedOrder = { orderId: string; amountMinor: number; currency: string; keyId: string; gateway: string };
export type VerifyInput = { orderId: string; paymentId: string; signature: string };

export interface PaymentGateway {
  readonly name: string;
  createOrder(amountMinor: number, receipt: string, notes?: Record<string, string>): Promise<CreatedOrder>;
  verifyPayment(input: VerifyInput): Promise<boolean>;
  verifyWebhook(rawBody: string, signature: string): boolean;
  refundPayment(gatewayPaymentId: string, amountMinor: number): Promise<{ refundId: string }>;
}

// --- Mock (default) — auto-succeeds; lets every flow work without real keys ---
class MockGateway implements PaymentGateway {
  readonly name = "mock";
  async createOrder(amountMinor: number): Promise<CreatedOrder> {
    return { orderId: `mock_order_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6)}`, amountMinor, currency: "INR", keyId: "mock", gateway: "mock" };
  }
  async verifyPayment(): Promise<boolean> { return true; }
  // Mock has no real webhooks — reject so the endpoint can't be abused to settle.
  verifyWebhook(): boolean { return false; }
  async refundPayment(): Promise<{ refundId: string }> { return { refundId: `mock_rfnd_${Date.now().toString(36)}` }; }
}

// --- Razorpay (real) — REST API + HMAC signature verification ---
class RazorpayGateway implements PaymentGateway {
  readonly name = "razorpay";
  private keyId = process.env.RAZORPAY_KEY_ID || "";
  private keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  private webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";

  private authHeader() {
    return "Basic " + Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64");
  }

  async createOrder(amountMinor: number, receipt: string, notes?: Record<string, string>): Promise<CreatedOrder> {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: this.authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountMinor, currency: "INR", receipt, notes }),
    });
    if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`);
    const data = (await res.json()) as { id: string };
    return { orderId: data.id, amountMinor, currency: "INR", keyId: this.keyId, gateway: "razorpay" };
  }

  async verifyPayment({ orderId, paymentId, signature }: VerifyInput): Promise<boolean> {
    const expected = crypto.createHmac("sha256", this.keySecret).update(`${orderId}|${paymentId}`).digest("hex");
    return safeEqual(expected, signature);
  }

  verifyWebhook(rawBody: string, signature: string): boolean {
    const expected = crypto.createHmac("sha256", this.webhookSecret).update(rawBody).digest("hex");
    return safeEqual(expected, signature);
  }

  async refundPayment(gatewayPaymentId: string, amountMinor: number): Promise<{ refundId: string }> {
    const res = await fetch(`https://api.razorpay.com/v1/payments/${gatewayPaymentId}/refund`, {
      method: "POST",
      headers: { Authorization: this.authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountMinor }),
    });
    if (!res.ok) throw new Error(`Razorpay refund failed: ${res.status} ${await res.text()}`);
    const data = (await res.json()) as { id: string };
    return { refundId: data.id };
  }
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

// Future providers — implement PaymentGateway and register below.
function notImplemented(name: string): PaymentGateway {
  const fail = () => { throw new Error(`${name} gateway not implemented yet — set PAYMENT_GATEWAY=razorpay or mock.`); };
  return { name, createOrder: fail as never, verifyPayment: fail as never, verifyWebhook: () => false, refundPayment: fail as never };
}

const registry: Record<string, PaymentGateway> = {
  mock: new MockGateway(),
  razorpay: new RazorpayGateway(),
  cashfree: notImplemented("cashfree"),
  payu: notImplemented("payu"),
  phonepe: notImplemented("phonepe"),
  stripe: notImplemented("stripe"),
};

export const GATEWAY_NAME = (process.env.PAYMENT_GATEWAY || process.env.PAYMENTS_DRIVER || "mock").toLowerCase();
export const gateway: PaymentGateway = registry[GATEWAY_NAME] ?? registry.mock;
export const isMockGateway = gateway.name === "mock";
