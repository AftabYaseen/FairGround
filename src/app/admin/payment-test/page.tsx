import type { Metadata } from "next";
import { runPaymentTest } from "@/app/actions/payment-test";
import { VoidTestButton } from "@/components/admin/void-test-button";
import { HostedCardForm } from "@/components/billing/hosted-card-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { LocalTime } from "@/components/ui/client";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { TEST_CHARGE_DESCRIPTION, authnetEnv, isAuthnetConfigured } from "@/lib/authnet";
import { TEST_HOURLY_LIMIT, canVoidTestCharge, settlementLabel, syncUnsettledTestCharges, testResultLabel, testResultTone } from "@/lib/payment-test";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin: test payment" };

function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function adminLabel(profile: { full_name: string; email: string } | { full_name: string; email: string }[] | null): string {
  const row = Array.isArray(profile) ? profile[0] : profile;
  const name = row?.full_name?.trim();
  return name || row?.email || "Admin";
}

export default async function AdminPaymentTestPage() {
  await requireRole("admin", "/admin/payment-test");
  try {
    await syncUnsettledTestCharges();
  } catch (err) {
    console.error("[payment-test] sync failed:", err);
  }

  const supabase = await createClient();
  const { data: tests, error } = await supabase
    .from("payment_tests")
    .select(
      "id, amount_cents, invoice_number, description, status, authnet_transaction_id, response_code, response_message, transaction_status, voided_at, created_at, profiles(full_name, email)",
    )
    .order("created_at", { ascending: false })
    .limit(30);

  const configured = isAuthnetConfigured();
  const env = authnetEnv();
  const apiLoginId = process.env.NEXT_PUBLIC_AUTHNET_API_LOGIN_ID ?? "";
  const clientKey = process.env.NEXT_PUBLIC_AUTHNET_CLIENT_KEY ?? "";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Test payment"
        description="Charge exactly $1.00 to confirm Authorize.net end to end, then void it the same day, before the batch settles."
      />

      {env === "production" ? (
        <Alert tone="warning" title="Live charge">
          This uses the production Authorize.net account. The invoice number starts with FG-TEST- and the description is {TEST_CHARGE_DESCRIPTION}. Each admin can run {TEST_HOURLY_LIMIT} test charges per hour. Card details stay in Authorize.net&apos;s form.
        </Alert>
      ) : (
        <Alert tone="info" title="Sandbox">
          Authorize.net sandbox is selected. This $1.00 charge does not move real money. Each admin can run {TEST_HOURLY_LIMIT} test charges per hour.
        </Alert>
      )}

      {configured ? (
        <section className="max-w-2xl space-y-4">
          <h2 className="text-xl">New test charge</h2>
          <p className="text-muted">
            Card number, expiry and security code are typed into Authorize.net&apos;s secure form. FairGround only receives a single-use token, then charges $1.00.
          </p>
          <HostedCardForm action={runPaymentTest} submitLabel="Charge $1.00" keepOpen apiLoginId={apiLoginId} clientKey={clientKey} env={env} />
        </section>
      ) : (
        <Alert tone="warning" title="Authorize.net keys are not set">
          Add the API login id, transaction key and client key before running a test charge.
        </Alert>
      )}

      <section className="space-y-3">
        <h2 className="text-xl">Test charges</h2>
        <p className="text-sm text-muted">Unsettled charges can be voided. After a charge settles, void is no longer available.</p>
        {error ? (
          <p className="text-danger">Could not load test charges: {error.message}</p>
        ) : tests?.length ? (
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Invoice</Th>
                <Th className="text-right">Amount</Th>
                <Th>Result</Th>
                <Th>Transaction</Th>
                <Th>Response</Th>
                <Th>Settlement</Th>
              </tr>
            </thead>
            <tbody>
              {tests.map((row) => {
                const voidable = canVoidTestCharge(row);
                return (
                  <tr key={row.id}>
                    <Td>
                      <LocalTime iso={row.created_at} />
                      <p className="text-xs text-muted">{adminLabel(row.profiles)}</p>
                    </Td>
                    <Td>
                      <span className="tabular">{row.invoice_number}</span>
                      <p className="text-xs text-muted">{row.description}</p>
                    </Td>
                    <Td className="tabular text-right">{dollars(row.amount_cents)}</Td>
                    <Td>
                      <Badge tone={testResultTone(row.status)}>{testResultLabel(row.status)}</Badge>
                    </Td>
                    <Td className="tabular text-sm">{row.authnet_transaction_id ?? "None"}</Td>
                    <Td>
                      <p>{row.response_message}</p>
                      {row.response_code ? <p className="text-xs text-muted">Code {row.response_code}</p> : null}
                    </Td>
                    <Td>
                      <p>{settlementLabel(row)}</p>
                      {voidable ? (
                        <div className="mt-2">
                          <VoidTestButton id={row.id} />
                        </div>
                      ) : null}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <EmptyState title="No test charges yet" />
        )}
      </section>
    </div>
  );
}
