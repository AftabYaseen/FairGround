"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { checkRole } from "@/lib/auth";
import { isAuthnetConfigured } from "@/lib/authnet";
import type { FormState } from "@/lib/form-state";
import { runAdminTestCharge, voidRecordedTestCharge } from "@/lib/payment-test";

// Only the nonce from Authorize.net's hosted form (AcceptUI) and the billing address arrive
// here. Card numbers are typed into Authorize.net's iframe and never reach FairGround.
const cardSchema = z.object({
  dataDescriptor: z.literal("COMMON.ACCEPT.INAPP.PAYMENT"),
  dataValue: z.string().min(10).max(8000),
  firstName: z.string().trim().min(1, "Enter the first name on the card.").max(50),
  lastName: z.string().trim().min(1, "Enter the last name on the card.").max(50),
  address: z.string().trim().min(3, "Enter the billing street address.").max(60),
  city: z.string().trim().max(40).optional().default(""),
  state: z.string().trim().max(40).optional().default(""),
  zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter the billing ZIP code."),
});

export async function runPaymentTest(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await checkRole("admin");
  if (!session) return { error: "Only an admin can run a test charge." };
  if (!isAuthnetConfigured()) return { error: "Payments are not configured." };

  const card = cardSchema.safeParse(Object.fromEntries(formData));
  if (!card.success) {
    return { error: "Please check the billing details.", fieldErrors: z.flattenError(card.error).fieldErrors };
  }

  const { dataDescriptor, dataValue, ...billTo } = card.data;
  const result = await runAdminTestCharge({
    adminId: session.userId,
    opaqueData: { dataDescriptor, dataValue },
    billTo,
  });
  revalidatePath("/admin/payment-test");
  return result.ok ? { ok: true, message: result.message } : { error: result.message };
}

export async function voidPaymentTest(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await checkRole("admin");
  if (!session) return { error: "Only an admin can void a test charge." };
  const parsed = z.object({ id: z.uuid() }).safeParse({ id: formData.get("id") });
  if (!parsed.success) return { error: "That test charge could not be found." };
  const result = await voidRecordedTestCharge(parsed.data.id);
  revalidatePath("/admin/payment-test");
  return result.ok ? { ok: true, message: result.message } : { error: result.message };
}
