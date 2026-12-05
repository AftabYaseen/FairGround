import { after, NextResponse, type NextRequest } from "next/server";
import { getTransactionDetails, hasFgPrefix, isTestInvoice, logForeign, verifyWebhookSignature } from "@/lib/authnet";
import { markSubscriptionStatus, recordSubscriptionPayment } from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Authorize.net webhooks. Verified with X-ANET-Signature.
 *
 * The production merchant account is shared with other apps (Coupersville, At The Roc), so
 * this endpoint also receives their events. Anything whose subscription, customer profile or
 * transaction is not in our database is ignored: not stored in billing_events, never acted on,
 * logged at debug level only, and answered with a plain 200 so Authorize.net does not retry.
 */

type Notification = {
  notificationId?: string;
  eventType?: string;
  eventDate?: string;
  payload?: {
    id?: string | number;
    entityName?: string;
    status?: string;
    responseCode?: number;
    authAmount?: number;
    invoiceNumber?: string;
    profile?: { customerProfileId?: string | number };
  };
};

type Admin = ReturnType<typeof createAdminClient>;

const SUBSCRIPTION_STATUS: Record<string, string> = {
  "net.authorize.customer.subscription.suspended": "suspended",
  "net.authorize.customer.subscription.terminated": "terminated",
  "net.authorize.customer.subscription.cancelled": "canceled",
  "net.authorize.customer.subscription.failed": "suspended",
  "net.authorize.customer.subscription.expired": "expired",
};

const PAYMENT_EVENT = "net.authorize.payment.authcapture.created";

type Ownership =
  | { kind: "subscription"; subscriptionId: string; status: string }
  | { kind: "payment"; subscriptionId: string; tx: NonNullable<Awaited<ReturnType<typeof getTransactionDetails>>> }
  | { kind: "ignore"; reason: string };

async function ownsSubscription(admin: Admin, subscriptionId: string): Promise<boolean> {
  const { data } = await admin.from("billing_accounts").select("provider_id").eq("arb_subscription_id", subscriptionId).maybeSingle();
  return Boolean(data);
}

async function ownsCustomerProfile(admin: Admin, customerProfileId: string): Promise<boolean> {
  const { data } = await admin
    .from("billing_accounts")
    .select("provider_id")
    .eq("authnet_customer_profile_id", customerProfileId)
    .maybeSingle();
  return Boolean(data);
}

/** Subscription events: a database lookup, fast enough to do before answering. */
async function classifySubscription(admin: Admin, n: Notification): Promise<Ownership> {
  const id = n.payload?.id != null ? String(n.payload.id) : null;
  const status = SUBSCRIPTION_STATUS[n.eventType ?? ""];
  if (!id || !status) return { kind: "ignore", reason: "unhandled event" };
  if (!(await ownsSubscription(admin, id))) return { kind: "ignore", reason: "subscription not ours" };
  const profileId = n.payload?.profile?.customerProfileId;
  if (profileId != null && !(await ownsCustomerProfile(admin, String(profileId)))) {
    return { kind: "ignore", reason: "customer profile not ours" };
  }
  return { kind: "subscription", subscriptionId: id, status };
}

/**
 * Payment events need the transaction details (an API call), so this runs after answering.
 * Only ARB charges on our subscriptions are processed. Our one-off charges are recorded when
 * we make them, so a payment we already have an invoice for is also ignored.
 */
async function classifyPayment(admin: Admin, n: Notification): Promise<Ownership> {
  const transId = n.payload?.id != null ? String(n.payload.id) : null;
  if (!transId) return { kind: "ignore", reason: "no transaction id" };
  // Quick filter: every FairGround charge carries an FG- invoice number.
  const inv = n.payload?.invoiceNumber;
  // Admin $1 test charges share the FG- prefix but are not subscriptions or invoices.
  if (isTestInvoice(inv)) return { kind: "ignore", reason: "admin test charge" };
  if (inv && !hasFgPrefix(inv)) return { kind: "ignore", reason: "invoice number not FG-" };

  const tx = await getTransactionDetails(transId);
  const subscriptionId = tx?.subscription?.id != null ? String(tx.subscription.id) : null;
  if (!tx || !subscriptionId) return { kind: "ignore", reason: "not a subscription charge" };
  if (!(await ownsSubscription(admin, subscriptionId))) return { kind: "ignore", reason: "subscription not ours" };
  const profileId = tx.profile?.customerProfileId;
  if (profileId && !(await ownsCustomerProfile(admin, String(profileId)))) {
    return { kind: "ignore", reason: "customer profile not ours" };
  }
  return { kind: "payment", subscriptionId, tx };
}

async function processOwned(o: Ownership) {
  if (o.kind === "subscription") {
    await markSubscriptionStatus(
      o.subscriptionId,
      o.status,
      o.status === "canceled" ? "Subscription canceled" : `Your subscription was ${o.status} by the payment processor`,
    );
  } else if (o.kind === "payment") {
    await recordSubscriptionPayment({
      subscriptionId: o.subscriptionId,
      transId: o.tx.transId,
      approved: Number(o.tx.responseCode) === 1,
      amountCents: o.tx.authAmount != null ? Math.round(Number(o.tx.authAmount) * 100) : null,
      submittedAt: o.tx.submitTimeUTC ?? null,
      reason: o.tx.responseReasonDescription ?? null,
    });
  }
}

/** Logs an owned event once (by notification id). Returns false if it is a duplicate or failed. */
async function logEvent(admin: Admin, n: Notification): Promise<"new" | "duplicate" | "failed"> {
  const { error } = await admin
    .from("billing_events")
    .insert({ notification_id: n.notificationId as string, event_type: n.eventType as string, payload: n as never });
  if (!error) return "new";
  if (error.code === "23505") return "duplicate";
  console.error("[webhook] log failed:", error.message);
  return "failed";
}

async function runAndMark(admin: Admin, n: Notification, o: Ownership) {
  let errorText: string | null = null;
  try {
    await processOwned(o);
  } catch (err) {
    errorText = err instanceof Error ? err.message : String(err);
    console.error("[webhook] processing failed:", errorText);
  }
  await admin
    .from("billing_events")
    .update({ processed_at: new Date().toISOString(), error: errorText })
    .eq("notification_id", n.notificationId as string);
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-anet-signature"))) {
    console.warn("[webhook] rejected: bad or missing signature");
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let n: Notification;
  try {
    n = JSON.parse(raw) as Notification;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!n.notificationId || !n.eventType) return NextResponse.json({ ok: true });

  const isPayment = n.eventType === PAYMENT_EVENT;
  if (!isPayment && !SUBSCRIPTION_STATUS[n.eventType]) {
    logForeign("webhook event", { eventType: n.eventType, notificationId: n.notificationId });
    return NextResponse.json({ ok: true });
  }

  let admin: Admin;
  try {
    admin = createAdminClient();
  } catch (err) {
    console.error("[webhook] admin client unavailable:", err);
    return NextResponse.json({ error: "not configured" }, { status: 500 });
  }

  if (!isPayment) {
    const o = await classifySubscription(admin, n);
    if (o.kind === "ignore") {
      logForeign("webhook event", { eventType: n.eventType, notificationId: n.notificationId, id: n.payload?.id, reason: o.reason });
      return NextResponse.json({ ok: true });
    }
    const logged = await logEvent(admin, n);
    if (logged === "duplicate") return NextResponse.json({ ok: true, duplicate: true });
    if (logged === "failed") return NextResponse.json({ error: "log failed" }, { status: 500 });
    after(() => runAndMark(admin, n, o));
    return NextResponse.json({ ok: true });
  }

  // Payment events: answer quickly (Authorize.net retries slow endpoints), then look up the
  // transaction. Nothing is stored unless it turns out to be ours.
  after(async () => {
    try {
      const o = await classifyPayment(admin, n);
      if (o.kind === "ignore") {
        logForeign("webhook event", { eventType: n.eventType, notificationId: n.notificationId, id: n.payload?.id, reason: o.reason });
        return;
      }
      if ((await logEvent(admin, n)) !== "new") return;
      await runAndMark(admin, n, o);
    } catch (err) {
      // A missed payment event is caught by the daily reconciliation.
      console.error("[webhook] payment event failed:", err instanceof Error ? err.message : err);
    }
  });
  return NextResponse.json({ ok: true });
}
