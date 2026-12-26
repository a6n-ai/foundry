"use client";

import { sanitizeClientError } from "@foundry/commons/util/client-error";
import { ResponsiveDialog } from "@foundry/design-system";
import { Button } from "@foundry/ui/button";
import { Skeleton } from "@foundry/ui/skeleton";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import type { Appearance, Stripe } from "@stripe/stripe-js";
// /pure: the main entry injects js.stripe.com on import, so every page would load it with Stripe off.
import { loadStripe } from "@stripe/stripe-js/pure";
import { type ReactNode, useRef, useState } from "react";

export type CardPrefill = {
  name: string;
  email: string;
  phone?: string | null;
  address: { line1: string; line2: string; city: string; state: string; postal_code: string; country: string };
};

/** What the app's server said about one confirmation token. */
export type CardPayResult =
  | { kind: "paid" }
  | { kind: "processing" }
  /** The bank wants the customer to approve the charge (3D Secure). */
  | { kind: "requires_action"; clientSecret: string }
  | { kind: "failed"; message: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  publishableKey: string;
  amountCents: number;
  currency: string;
  prefill: CardPrefill;
  appearance?: Appearance;
  payLabel: string;
  /** Set when the server charges with a Stripe customer, which keeps the card. The two must agree or Stripe refuses the charge. */
  saveCard?: boolean;
  /** Charges the token on the server. The amount is the server's own, never one sent from here. */
  pay: (confirmationTokenId: string) => Promise<CardPayResult>;
  /** Asks the server where the payment stands after the bank step. */
  afterAction: () => Promise<"paid" | "processing">;
  onDone: (outcome: "paid" | "processing") => void;
  children?: ReactNode;
};

const loaded = new Map<string, Promise<Stripe | null>>();
function stripeFor(key: string) {
  let p = loaded.get(key);
  if (!p) {
    p = loadStripe(key);
    loaded.set(key, p);
    // A failed load must not be remembered, or Retry could never work.
    p.catch(() => loaded.delete(key));
  }
  return p;
}

/** The card popup every client shares: Stripe's card fields and one pay button. The app supplies the charge behind it. */
export function CardPayDialog(props: Props) {
  const [busy, setBusy] = useState(false);
  return (
    // Closing mid-charge would hide the result of a payment that may still go through.
    <ResponsiveDialog open={props.open} onOpenChange={(open) => !busy && props.onOpenChange(open)} direction="bottom" title="Pay by card" description="Your card is entered securely with Stripe.">
      {props.open ? <CardForm {...props} onBusyChange={setBusy} /> : null}
    </ResponsiveDialog>
  );
}

type FormProps = Props & { onBusyChange: (busy: boolean) => void };

function CardForm(props: FormProps) {
  return (
    <Elements stripe={stripeFor(props.publishableKey)} options={{ mode: "payment", amount: props.amountCents, currency: props.currency.toLowerCase(), ...(props.saveCard ? { setupFutureUsage: "off_session" as const } : {}), appearance: props.appearance }}>
      <Fields {...props} />
    </Elements>
  );
}

function Fields({ prefill, payLabel, pay, afterAction, onDone, onBusyChange, children }: FormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  async function charge(): Promise<"paid" | "processing" | { error: string }> {
    if (!stripe || !elements) return { error: "The card form is still loading. Try again." };
    const { error: submitError } = await elements.submit();
    if (submitError) return { error: submitError.message ?? "Check your card details" };
    const { name, email, phone, address } = prefill;
    const { error: tokenError, confirmationToken } = await stripe.createConfirmationToken({
      elements,
      // The billing fields are hidden, so Stripe needs them here.
      params: { payment_method_data: { billing_details: { name, email, phone: phone ?? "", address } } },
    });
    if (tokenError || !confirmationToken) return { error: tokenError?.message ?? "Could not read your card" };
    const res = await pay(confirmationToken.id);
    if (res.kind === "failed") return { error: res.message };
    if (res.kind !== "requires_action") return res.kind;
    const { error: actionError } = await stripe.handleNextAction({ clientSecret: res.clientSecret });
    if (actionError) return { error: actionError.message ?? "Your bank did not approve the payment" };
    // The bank step passed, so an unreachable server means "not known yet", never "not paid".
    return afterAction().catch(() => "processing" as const);
  }

  async function run() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    onBusyChange(true);
    setError(null);
    try {
      const res = await charge();
      if (typeof res === "string") onDone(res);
      else setError(res.error);
    } catch (e) {
      setError(sanitizeClientError(e));
    } finally {
      inFlight.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {ready ? null : <Skeleton className="h-40 w-full" />}
      <PaymentElement
        onReady={() => setReady(true)}
        onLoadError={() => setError("The card form could not load. Close it and try again.")}
        options={{ layout: "tabs", fields: { billingDetails: { name: "never", email: "never", phone: "never", address: "never" } } }}
      />
      {children}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button size="lg" className="min-h-12 w-full" disabled={!stripe || !ready || busy} onClick={() => void run()}>
        {busy ? "Paying" : payLabel}
      </Button>
    </div>
  );
}
