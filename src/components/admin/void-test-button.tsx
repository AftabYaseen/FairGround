"use client";

import { useActionState } from "react";
import { voidPaymentTest } from "@/app/actions/payment-test";
import { SubmitButton } from "@/components/ui/client";
import { initialFormState } from "@/lib/form-state";

export function VoidTestButton({ id }: { id: string }) {
  const [state, action] = useActionState(voidPaymentTest, initialFormState);
  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="danger" size="sm" pendingText="Voiding">
        Void
      </SubmitButton>
      {state.error ? (
        <p className="max-w-48 text-xs font-medium text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.ok && state.message ? <p className="max-w-48 text-xs text-muted">{state.message}</p> : null}
    </form>
  );
}
