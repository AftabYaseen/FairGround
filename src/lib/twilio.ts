import "server-only";
import twilio from "twilio";
import { isUsPhone } from "@/lib/format";

/**
 * Twilio Verify, authenticated with an API key (not the account Auth Token):
 *   twilio(TWILIO_API_KEY_SID, TWILIO_API_KEY_SECRET, { accountSid: TWILIO_ACCOUNT_SID })
 * If any key is missing, callers get { ok: false, reason: "not_configured" }.
 * A dev bypass exists only for local `next dev` (see phoneBypassAllowed). It never
 * runs when NODE_ENV is production or when VERCEL is set.
 *
 * The FairGround Verify service only sends to US numbers. Callers should check
 * isUsPhone() first; Twilio's geo-permission errors also map to "not_us".
 */

type VerifyResult =
  | { ok: true; status: string }
  | { ok: false; reason: "not_configured" | "invalid_code" | "not_us" | "provider_error"; message?: string };

type TwilioClient = ReturnType<typeof twilio>;

// Twilio error codes that mean "this number cannot be reached by this service".
const GEO_ERROR_CODES = new Set([21408, 21612, 60205, 60410, 60605]);

function config() {
  const apiKeySid = process.env.TWILIO_API_KEY_SID;
  const apiKeySecret = process.env.TWILIO_API_KEY_SECRET;
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!apiKeySid || !apiKeySecret || !accountSid || !service) return null;
  return { apiKeySid, apiKeySecret, accountSid, service };
}

let cached: { client: TwilioClient; service: string } | null = null;

function verifyService() {
  const c = config();
  if (!c) return null;
  if (!cached) {
    cached = { client: twilio(c.apiKeySid, c.apiKeySecret, { accountSid: c.accountSid }), service: c.service };
  }
  return cached.client.verify.v2.services(cached.service);
}

export function isTwilioConfigured(): boolean {
  return config() !== null;
}

/**
 * Skips SMS only on a local `next dev` machine, and only when Twilio is not configured.
 * Vercel (production and preview) always has NODE_ENV=production, and also sets VERCEL,
 * so ALLOW_UNVERIFIED_PHONE cannot skip verification there.
 */
export function phoneBypassAllowed(): boolean {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) return false;
  return process.env.ALLOW_UNVERIFIED_PHONE === "true" && !isTwilioConfigured();
}

export { isUsPhone };

function errorInfo(err: unknown): { status?: number; code?: number; message?: string } {
  if (err && typeof err === "object") {
    const e = err as { status?: unknown; code?: unknown; message?: unknown };
    return {
      status: typeof e.status === "number" ? e.status : undefined,
      code: typeof e.code === "number" ? e.code : undefined,
      message: typeof e.message === "string" ? e.message : undefined,
    };
  }
  return {};
}

export async function startPhoneVerification(phoneE164: string): Promise<VerifyResult> {
  if (!isUsPhone(phoneE164)) return { ok: false, reason: "not_us" };
  const svc = verifyService();
  if (!svc) return { ok: false, reason: "not_configured" };
  try {
    const v = await svc.verifications.create({ to: phoneE164, channel: "sms" });
    return { ok: true, status: v.status ?? "pending" };
  } catch (err) {
    const info = errorInfo(err);
    if (info.code && GEO_ERROR_CODES.has(info.code)) return { ok: false, reason: "not_us", message: info.message };
    console.error("[twilio] start verification failed:", info.status, info.code, info.message);
    return { ok: false, reason: "provider_error", message: info.message };
  }
}

export async function checkPhoneVerification(phoneE164: string, code: string): Promise<VerifyResult> {
  const svc = verifyService();
  if (!svc) return { ok: false, reason: "not_configured" };
  try {
    const check = await svc.verificationChecks.create({ to: phoneE164, code });
    return check.status === "approved" ? { ok: true, status: "approved" } : { ok: false, reason: "invalid_code" };
  } catch (err) {
    const info = errorInfo(err);
    // 404 means the verification expired, was already used, or never existed.
    if (info.status === 404) return { ok: false, reason: "invalid_code" };
    console.error("[twilio] verification check failed:", info.status, info.code, info.message);
    return { ok: false, reason: "provider_error", message: info.message };
  }
}
