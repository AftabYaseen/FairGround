"use client";

import { Lock } from "lucide-react";
import { useActionState, useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { initialFormState, type FormState } from "@/lib/form-state";

/**
 * Card entry through Authorize.net's hosted payment information form (AcceptUI).
 * The card number, expiry and security code are typed into Authorize.net's own iframe
 * lightbox, never into a FairGround page, which keeps us at PCI DSS SAQ A.
 * AcceptUI hands back a single-use nonce (opaqueData, valid 15 minutes); the Server Action
 * receives only that nonce and the billing address below.
 */

type AcceptUIResponse = {
  messages: { resultCode: "Ok" | "Error"; message: { code: string; text: string }[] };
  opaqueData?: { dataDescriptor: string; dataValue: string };
};

const ACCEPT_UI_JS = {
  sandbox: "https://jstest.authorize.net/v3/AcceptUI.js",
  production: "https://js.authorize.net/v3/AcceptUI.js",
};

// Elements AcceptUI.js injects into the page. Removed on unmount so the library can start
// cleanly the next time the form mounts (it only binds buttons that exist when it loads).
const ACCEPT_UI_NODES = ["AcceptUIBackground", "AcceptUIContainer"];

function removeAcceptUI() {
  document.querySelectorAll("script[data-fg-acceptui]").forEach((s) => s.remove());
  for (const id of ACCEPT_UI_NODES) document.getElementById(id)?.remove();
}

export function HostedCardForm({
  action,
  submitLabel,
  consent,
  apiLoginId,
  clientKey,
  env,
  keepOpen = false,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  consent?: ReactNode;
  apiLoginId: string;
  clientKey: string;
  env: "sandbox" | "production";
  /** When true, a successful charge leaves the form on screen so another charge can be run. */
  keepOpen?: boolean;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const [pending, startTransition] = useTransition();
  const [clientError, setClientError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const hostedButtonRef = useRef<HTMLButtonElement>(null);
  const handlerName = `fgAcceptUI_${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const fe = state.fieldErrors ?? {};

  // Register the response handler AcceptUI calls by name, then load the library after the
  // hosted button is in the DOM (AcceptUI requires that order).
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w[handlerName] = (res: AcceptUIResponse) => {
      if (res.messages?.resultCode !== "Ok" || !res.opaqueData) {
        const msg = res.messages?.message?.[0];
        // E_WC_* codes are browser-side errors; users closing the form are not errors.
        setClientError(msg?.text ?? "The card could not be checked. Please try again.");
        return;
      }
      const form = formRef.current;
      if (!form) return;
      const fd = new FormData(form);
      fd.set("dataDescriptor", res.opaqueData.dataDescriptor);
      fd.set("dataValue", res.opaqueData.dataValue);
      startTransition(() => formAction(fd));
    };

    removeAcceptUI();
    const script = document.createElement("script");
    script.src = ACCEPT_UI_JS[env];
    script.charset = "utf-8";
    script.async = true;
    script.dataset.fgAcceptui = "1";
    script.onload = () => setReady(true);
    script.onerror = () => setClientError("The secure card form could not load. Please refresh the page and try again.");
    document.body.appendChild(script);

    return () => {
      delete w[handlerName];
      removeAcceptUI();
    };
  }, [env, handlerName, formAction]);

  // Our button checks the address and consent first, then opens the hosted form.
  function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setClientError(null);
    const form = formRef.current;
    if (!form || !ready || !hostedButtonRef.current) {
      setClientError("The secure card form is still loading. Please try again in a moment.");
      return;
    }
    const fd = new FormData(form);
    const missing = ["firstName", "lastName", "address", "zip"].filter((k) => !String(fd.get(k) ?? "").trim());
    if (missing.length) {
      setClientError("Please fill in your name, street address and ZIP code.");
      return;
    }
    if (!/^\d{5}(-\d{4})?$/.test(String(fd.get("zip")).trim())) {
      setClientError("Enter a 5-digit ZIP code.");
      return;
    }
    if (consent && fd.get("consent") !== "on") {
      setClientError("Please tick the box to authorise the charges.");
      return;
    }
    hostedButtonRef.current.click();
  }

  if (state.ok && !keepOpen) return <Alert tone="success">{state.message}</Alert>;

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.ok && keepOpen ? <Alert tone="success">{state.message}</Alert> : null}
      {state.error || clientError ? <Alert tone="danger">{clientError ?? state.error}</Alert> : null}

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Billing address</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name on card" htmlFor="firstName" error={fe.firstName}>
            <Input id="firstName" name="firstName" autoComplete="cc-given-name" required />
          </Field>
          <Field label="Last name on card" htmlFor="lastName" error={fe.lastName}>
            <Input id="lastName" name="lastName" autoComplete="cc-family-name" required />
          </Field>
        </div>
        <Field label="Street address" htmlFor="address" error={fe.address}>
          <Input id="address" name="address" autoComplete="address-line1" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="City" htmlFor="city" error={fe.city}>
            <Input id="city" name="city" autoComplete="address-level2" />
          </Field>
          <Field label="State" htmlFor="state" error={fe.state}>
            <Input id="state" name="state" autoComplete="address-level1" />
          </Field>
          <Field label="ZIP" htmlFor="zip" error={fe.zip}>
            <Input id="zip" name="zip" autoComplete="postal-code" inputMode="numeric" className="tabular" required />
          </Field>
        </div>
      </fieldset>

      {consent ? (
        <label className="flex gap-3 rounded-[6px] border border-line bg-plaster p-4 text-[15px]">
          <Checkbox name="consent" />
          <span>{consent}</span>
        </label>
      ) : null}

      <div className="flex items-start gap-3 rounded-[10px] border border-line bg-white p-4 text-sm text-muted">
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-charcoal" />
        <p>
          Next, you enter your card in Authorize.net&apos;s secure form. Your card number goes straight to our payment processor.
          FairGround never sees or stores it.
        </p>
      </div>

      <button type="submit" disabled={pending || !ready} className={buttonClass("primary", "lg", "w-full sm:w-auto")}>
        {!ready ? "Loading secure form" : pending ? "Processing" : submitLabel}
      </button>

      {/* Opened by the button above once the form checks pass. AcceptUI binds to this class. */}
      <button
        ref={hostedButtonRef}
        type="button"
        className="AcceptUI hidden"
        tabIndex={-1}
        aria-hidden
        data-billingaddressoptions='{"show":false,"required":false}'
        data-apiloginid={apiLoginId}
        data-clientkey={clientKey}
        data-acceptuiformbtntxt={submitLabel.slice(0, 40)}
        data-acceptuiformheadertxt="Card details"
        data-paymentoptions='{"showCreditCard":true,"showBankAccount":false}'
        data-responsehandler={handlerName}
      />
    </form>
  );
}
