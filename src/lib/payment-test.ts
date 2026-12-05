import "server-only";

import { randomBytes } from "node:crypto";
import {
  TEST_CHARGE_CENTS,
  TEST_CHARGE_DESCRIPTION,
  TEST_INVOICE_PREFIX,
  chargeTestPayment,
  getTransactionDetails,
  isAuthnetConfigured,
  isTestInvoice,
  voidTestTransaction,
  type BillTo,
  type ChargeResult,
  type OpaqueData,
} from "@/lib/authnet";
import { createAdminClient } from "@/lib/supabase/admin";

export const TEST_HOURLY_LIMIT = 5;
const TEST_WINDOW_SECONDS = 60 * 60;
const TEST_INVOICE_RE = /^FG-TEST-[A-F0-9]{12}$/;

const SETTLED_STATUS = new Set(["settledSuccessfully", "refundSettledSuccessfully", "refundPendingSettlement", "settlementError"]);

const VOIDABLE_STATUS = new Set([
  "capturedPendingSettlement",
  "authorizedPendingCapture",
  "FDSPendingReview",
  "FDSAuthorizedPendingReview",
  "approvedReview",
  "underReview",
]);

export type TestChargeStatusRow = {
  status: string;
  authnet_transaction_id: string | null;
  transaction_status: string | null;
  voided_at: string | null;
};

export function newTestInvoiceNumber(): string {
  return `${TEST_INVOICE_PREFIX}${randomBytes(6).toString("hex").toUpperCase()}`;
}

/** True when an approved or held test charge can still be voided. */
export function canVoidTestCharge(row: TestChargeStatusRow): boolean {
  if (!row.authnet_transaction_id || row.voided_at) return false;
  if (row.status !== "approved" && row.status !== "held") return false;
  if (!row.transaction_status) return true;
  if (row.transaction_status === "voided" || SETTLED_STATUS.has(row.transaction_status)) return false;
  return VOIDABLE_STATUS.has(row.transaction_status);
}

export function testResultLabel(status: string): string {
  switch (status) {
    case "approved":
      return "Approved";
    case "declined":
      return "Declined";
    case "held":
      return "Held for review";
    case "voided":
      return "Voided";
    default:
      return "Error";
  }
}

export function testResultTone(status: string): "success" | "danger" | "warning" | "neutral" {
  switch (status) {
    case "approved":
      return "success";
    case "declined":
    case "error":
      return "danger";
    case "held":
      return "warning";
    default:
      return "neutral";
  }
}

export function settlementLabel(row: { status: string; transaction_status: string | null }): string {
  if (row.status === "voided" || row.transaction_status === "voided") return "Voided";
  if (row.status === "declined") return "Declined";
  if (row.status === "error") return "Not charged";
  if (row.transaction_status && SETTLED_STATUS.has(row.transaction_status)) return "Settled";
  if (!row.transaction_status || VOIDABLE_STATUS.has(row.transaction_status)) return "Unsettled";
  return row.transaction_status;
}

type Outcome = { ok: true; message: string } | { ok: false; message: string };

/**
 * Counts the attempt only when we are about to call Authorize.net.
 * Fails closed: a rate-limit outage does not send a live charge.
 */
async function consumeTestAttempt(adminId: string): Promise<"ok" | "limited" | "unavailable"> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("hit_rate_limit", {
      p_key: `admin:${adminId}:payment-test`,
      p_window_seconds: TEST_WINDOW_SECONDS,
      p_max: TEST_HOURLY_LIMIT,
    });
    if (error) {
      console.error("[payment-test] rate limit failed:", error.message);
      return "unavailable";
    }
    return data === false ? "limited" : "ok";
  } catch (err) {
    console.error("[payment-test] rate limit unavailable:", err);
    return "unavailable";
  }
}

function formatResult(result: ChargeResult, invoiceNumber: string): string {
  if (result.ok) {
    return `Approved. Transaction ${result.transId}. ${result.message} Invoice ${invoiceNumber}.`;
  }
  const label = result.status === "declined" ? "Declined" : result.status === "held" ? "Held for review" : "Error";
  const trans = result.transId ? ` Transaction ${result.transId}.` : "";
  return `${label}.${trans} ${result.message} Invoice ${invoiceNumber}.`;
}

async function insertTestCharge(input: { adminId: string; invoiceNumber: string; result: ChargeResult }): Promise<boolean> {
  const status = input.result.ok ? "approved" : input.result.status;
  const transId = input.result.transId;
  const message = (input.result.message || "No message returned.").slice(0, 500);
  const code = (input.result.ok ? "1" : input.result.code).slice(0, 32);
  const transactionStatus = input.result.ok
    ? "capturedPendingSettlement"
    : input.result.status === "declined"
      ? "declined"
      : input.result.status === "held"
        ? "underReview"
        : null;

  try {
    const admin = createAdminClient();
    const { error } = await admin.from("payment_tests").insert({
      admin_id: input.adminId,
      amount_cents: TEST_CHARGE_CENTS,
      invoice_number: input.invoiceNumber,
      description: TEST_CHARGE_DESCRIPTION,
      status,
      authnet_transaction_id: transId,
      response_code: code || null,
      response_message: message,
      transaction_status: transactionStatus,
    });
    if (error) {
      console.error("[payment-test] log insert failed:", error.message, { invoice: input.invoiceNumber, transId });
      return false;
    }
    return true;
  } catch (err) {
    console.error("[payment-test] log insert unavailable:", err);
    return false;
  }
}

export async function runAdminTestCharge(input: { adminId: string; opaqueData: OpaqueData; billTo: BillTo }): Promise<Outcome> {
  const gate = await consumeTestAttempt(input.adminId);
  if (gate === "limited") {
    return { ok: false, message: `Limit reached: ${TEST_HOURLY_LIMIT} test charges per hour. Please wait and try again.` };
  }
  if (gate === "unavailable") {
    return { ok: false, message: "The rate limit could not be checked, so the charge was not sent. Please try again." };
  }

  const invoiceNumber = newTestInvoiceNumber();
  if (!TEST_INVOICE_RE.test(invoiceNumber) || !isTestInvoice(invoiceNumber)) {
    return { ok: false, message: "Could not build a test invoice number. Please try again." };
  }

  const result = await chargeTestPayment({ opaqueData: input.opaqueData, invoiceNumber, billTo: input.billTo });
  const saved = await insertTestCharge({ adminId: input.adminId, invoiceNumber, result });
  const sentence = formatResult(result, invoiceNumber);

  if (result.ok && !saved) {
    console.error("[payment-test] approved charge was not logged", { invoiceNumber, transId: result.transId });
    const voided = await voidTestTransaction({ transId: result.transId, invoiceNumber });
    if (voided.ok) {
      return {
        ok: false,
        message: `The $1.00 charge was approved (transaction ${result.transId}) but the log could not be saved, so it was voided. Please try again.`,
      };
    }
    return {
      ok: false,
      message: `Approved, transaction ${result.transId}, but the log could not be saved and the void failed: ${voided.message} Void transaction ${result.transId} in Authorize.net today.`,
    };
  }

  if (!saved) return { ok: false, message: `${sentence} The result could not be saved to the log.` };
  return result.ok ? { ok: true, message: sentence } : { ok: false, message: sentence };
}

export async function voidRecordedTestCharge(id: string): Promise<Outcome> {
  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("payment_tests")
    .select("id, invoice_number, status, authnet_transaction_id, transaction_status, voided_at")
    .eq("id", id)
    .maybeSingle();
  if (error || !row) return { ok: false, message: "That test charge could not be found." };
  if (!isTestInvoice(row.invoice_number) || !TEST_INVOICE_RE.test(row.invoice_number)) {
    return { ok: false, message: "That row is not a FairGround test charge. It was not voided." };
  }
  if (row.status === "voided" || row.voided_at) return { ok: true, message: "This charge is already voided." };
  if (!row.authnet_transaction_id) return { ok: false, message: "This attempt has no transaction id to void." };
  if (!canVoidTestCharge(row)) return { ok: false, message: "This charge can no longer be voided." };

  const result = await voidTestTransaction({ transId: row.authnet_transaction_id, invoiceNumber: row.invoice_number });
  if (!result.ok) {
    if ((result.code === "SETTLED" || result.code === "NOT_VOIDABLE") && result.transactionStatus) {
      await admin.from("payment_tests").update({ transaction_status: result.transactionStatus }).eq("id", row.id);
    }
    return { ok: false, message: result.message };
  }

  const { error: updateError } = await admin
    .from("payment_tests")
    .update({ status: "voided", transaction_status: "voided", voided_at: new Date().toISOString() })
    .eq("id", row.id);
  if (updateError) {
    console.error("[payment-test] void saved at Authorize.net but the log update failed:", updateError.message, row.id);
    return { ok: true, message: `Voided. Transaction ${result.transId}. Refresh the page to see the updated status.` };
  }
  return { ok: true, message: `Voided. Transaction ${result.transId}. ${result.message}` };
}

/** Refresh settlement status for recent unsettled test charges so the void button stays accurate. */
export async function syncUnsettledTestCharges(): Promise<void> {
  if (!isAuthnetConfigured()) return;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payment_tests")
    .select("id, invoice_number, authnet_transaction_id, transaction_status")
    .in("status", ["approved", "held"])
    .is("voided_at", null)
    .order("created_at", { ascending: false })
    .limit(15);
  if (error) {
    console.error("[payment-test] sync list failed:", error.message);
    return;
  }

  await Promise.all(
    (data ?? []).map(async (row) => {
      if (!row.authnet_transaction_id) return;
      if (row.transaction_status && (SETTLED_STATUS.has(row.transaction_status) || row.transaction_status === "voided")) return;
      try {
        const tx = await getTransactionDetails(row.authnet_transaction_id);
        if (!tx?.transactionStatus) return;
        const txInvoice = tx.order?.invoiceNumber?.toUpperCase();
        if (txInvoice && txInvoice !== row.invoice_number.toUpperCase()) {
          console.error("[payment-test] sync skipped, invoice mismatch", row.id);
          return;
        }
        if (tx.transactionStatus === row.transaction_status) return;
        const patch: { transaction_status: string; status?: string; voided_at?: string } = { transaction_status: tx.transactionStatus };
        if (tx.transactionStatus === "voided") {
          patch.status = "voided";
          patch.voided_at = new Date().toISOString();
        }
        const { error: updateError } = await admin.from("payment_tests").update(patch).eq("id", row.id);
        if (updateError) console.error("[payment-test] sync update failed:", updateError.message);
      } catch (err) {
        console.error("[payment-test] sync row failed:", err);
      }
    }),
  );
}
