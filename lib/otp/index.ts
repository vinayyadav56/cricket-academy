// OTP delivery — Strategy pattern (mirrors lib/notify, lib/payments, lib/storage).
// Generation/verification live in lib/otp/service.ts; providers only DELIVER.
// Swap the provider via OTP_PROVIDER env with no business-logic change.

export type OtpDeliveryProvider = {
  /** Deliver an OTP code to a phone (or other address) for a given purpose. */
  send(to: string, code: string, purpose: string): Promise<void>;
};

/** Default — logs only. The code is also surfaced to the UI in dev for the demo. */
const dummyProvider: OtpDeliveryProvider = {
  async send(to, code, purpose) {
    console.log(`[otp:dummy] → ${to} | ${purpose} | code=${code}`);
  },
};

// Real providers fall back to logging until their SDK + keys are wired in.
function stub(name: string): OtpDeliveryProvider {
  return {
    async send(to, code, purpose) {
      console.log(`[otp:${name}] (stub) → ${to} | ${purpose} | code=${code}`);
    },
  };
}

const providers: Record<string, OtpDeliveryProvider> = {
  dummy: dummyProvider,
  twilio: stub("twilio"),
  msg91: stub("msg91"),
  awssns: stub("awssns"),
  gupshup: stub("gupshup"),
  kaleyra: stub("kaleyra"),
  whatsapp: stub("whatsapp"),
};

export const OTP_DRIVER = (process.env.OTP_PROVIDER || "dummy").toLowerCase();
export const isDummyOtp = OTP_DRIVER === "dummy";
export const otpProvider: OtpDeliveryProvider = providers[OTP_DRIVER] ?? dummyProvider;
