import { prisma } from "@/lib/db";

export type Channel = "INAPP" | "EMAIL" | "SMS" | "WHATSAPP";
export type SendResult = { status: "SENT" | "SKIPPED" | "FAILED"; ref?: string };

export interface ChannelDriver {
  send(to: string, subject: string, body: string): Promise<SendResult>;
}

/** Default LOG driver — prints and returns SKIPPED. Used until real keys exist. */
function logDriver(channel: string): ChannelDriver {
  return {
    async send(to, subject, body) {
      console.log(`[notify:${channel}] → ${to} | ${subject} | ${body.slice(0, 120)}`);
      return { status: "SKIPPED" };
    },
  };
}

// Real drivers (Resend / Twilio / Meta) are wired here when env keys are set.
// They intentionally fall back to log until then so nothing breaks.
function emailDriver(): ChannelDriver {
  return logDriver("email"); // TODO: resend/smtp when RESEND_API_KEY set
}
function smsDriver(): ChannelDriver {
  return logDriver("sms"); // TODO: twilio when TWILIO_* set
}
function whatsappDriver(): ChannelDriver {
  return logDriver("whatsapp"); // TODO: meta/twilio when configured
}

function driverFor(channel: Channel): ChannelDriver | null {
  switch (channel) {
    case "EMAIL":
      return emailDriver();
    case "SMS":
      return smsDriver();
    case "WHATSAPP":
      return whatsappDriver();
    default:
      return null; // INAPP has no outbound driver
  }
}

/**
 * Send to an external address (email/SMS/WhatsApp) with NO in-app row — used for
 * guest payers who have no user account. Best-effort; never throws.
 */
export async function notifyExternal(channel: Exclude<Channel, "INAPP">, to: string, subject: string, body: string): Promise<void> {
  try {
    const driver = driverFor(channel);
    await driver?.send(to, subject, body);
  } catch (err) {
    console.error("[notifyExternal] failed", err);
  }
}

/**
 * Create an in-app notification row, then (best-effort) fan out to an external
 * channel. The Notification row is the source of truth for the in-app bell.
 */
export async function dispatch(opts: {
  academyId: string;
  userId: string;
  kind: string;
  title: string;
  body?: string;
  channel?: Channel;
  to?: string; // email/phone for outbound channels
}): Promise<void> {
  const channel = opts.channel ?? "INAPP";
  let status: "PENDING" | "SENT" | "FAILED" | "SKIPPED" = "PENDING";

  if (channel !== "INAPP" && opts.to) {
    try {
      const driver = driverFor(channel);
      const res = await driver?.send(opts.to, opts.title, opts.body ?? "");
      status = res?.status ?? "FAILED";
    } catch (err) {
      console.error("[notify] send failed", err);
      status = "FAILED";
    }
  }

  await prisma.notification.create({
    data: {
      academyId: opts.academyId,
      userId: opts.userId,
      kind: opts.kind,
      title: opts.title,
      body: opts.body,
      channel,
      status: channel === "INAPP" ? "SENT" : status,
    },
  });
}
