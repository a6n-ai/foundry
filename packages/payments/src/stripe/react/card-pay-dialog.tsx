"use client";

import { sanitizeClientError } from "@foundry/commons/util/client-error";
import { ResponsiveDialog } from "@foundry/design-system";
import { Button } from "@foundry/ui/button";
import { cn } from "@foundry/ui/cn";
import { Skeleton } from "@foundry/ui/skeleton";
import { Elements, ExpressCheckoutElement, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import type { Appearance, Stripe, StripeElements } from "@stripe/stripe-js";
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

/** The card popup every client shares: the device's wallets, Stripe's card fields and one pay button. The app supplies the charge behind it. */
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
type TokenParams = NonNullable<Parameters<Stripe["createConfirmationToken"]>[0]["params"]>;
type Charge = (stripe: Stripe | null, elements: StripeElements | null, params?: TokenParams) => Promise<void>;

/** Wallets and card fields sit in separate Elements, so a wallet payment never asks for the empty card fields. */
function CardForm({ publishableKey, amountCents, currency, saveCard, appearance, prefill, payLabel, pay, afterAction, onDone, onBusyChange, children }: FormProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  async function charge(stripe: Stripe | null, elements: StripeElements | null, params?: TokenParams): Promise<"paid" | "processing" | { error: string }> {
    if (!stripe || !elements) return { error: "The card form is still loading. Try again." };
    const { error: submitError } = await elements.submit();
    if (submitError) return { error: submitError.message ?? "Check your card details" };
    const { error: tokenError, confirmationToken } = await stripe.createConfirmationToken({ elements, ...(params ? { params } : {}) });
    if (tokenError || !confirmationToken) return { error: tokenError?.message ?? "Could not read your card" };
    const res = await pay(confirmationToken.id);
    if (res.kind === "failed") return { error: res.message };
    if (res.kind !== "requires_action") return res.kind;
    const { error: actionError } = await stripe.handleNextAction({ clientSecret: res.clientSecret });
    if (actionError) return { error: actionError.message ?? "Your bank did not approve the payment" };
    // The bank step passed, so an unreachable server means "not known yet", never "not paid".
    return afterAction().catch(() => "processing" as const);
  }

  const run: Charge = async (stripe, elements, params) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    onBusyChange(true);
    setError(null);
    try {
      const res = await charge(stripe, elements, params);
      if (typeof res === "string") onDone(res);
      else setError(res.error);
    } catch (e) {
      setError(sanitizeClientError(e));
    } finally {
      inFlight.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  };

  const options = { mode: "payment" as const, amount: amountCents, currency: currency.toLowerCase(), ...(saveCard ? { setupFutureUsage: "off_session" as const } : {}) };
  return (
    <div className="flex flex-col gap-4">
      <Elements stripe={stripeFor(publishableKey)} options={{ ...options, appearance: { ...appearance, variables: { ...appearance?.variables, borderRadius: "999px" } } }}>
        <Wallets busy={busy} run={run} />
      </Elements>
      <Elements stripe={stripeFor(publishableKey)} options={{ ...options, appearance }}>
        <Fields busy={busy} run={run} prefill={prefill} payLabel={payLabel} onLoadError={() => setError("The card form could not load. Close it and try again.")}>
          {children}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </Fields>
      </Elements>
    </div>
  );
}

/** Apple Pay, Google Pay and Link, whichever this device and the Stripe account offer. Nothing shows when none does. */
function Wallets({ busy, run }: { busy: boolean; run: Charge }) {
  const stripe = useStripe();
  const elements = useElements();
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");
  return (
    <div className={state === "none" ? "hidden" : "flex flex-col gap-4"}>
      <div className="relative min-h-12">
        {state === "loading" ? <Skeleton aria-hidden className="absolute inset-0 rounded-full" /> : null}
        <div inert={busy || state !== "ready"} className={cn("transition-opacity duration-200", state !== "ready" ? "opacity-0" : busy && "opacity-50")}>
          <ExpressCheckoutElement
            options={{ buttonHeight: 48 }}
            onReady={(e) => setState(e.availablePaymentMethods ? "ready" : "none")}
            onLoadError={() => setState("none")}
            onConfirm={() => run(stripe, elements)}
          />
        </div>
      </div>
      <p className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or pay by card</p>
    </div>
  );
}

function Fields({ busy, run, prefill, payLabel, onLoadError, children }: { busy: boolean; run: Charge; prefill: CardPrefill; payLabel: string; onLoadError: () => void; children: ReactNode }) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const { name, email, phone, address } = prefill;
  return (
    <>
      {ready ? null : <Skeleton className="h-40 w-full" />}
      <PaymentElement
        onReady={() => setReady(true)}
        onLoadError={onLoadError}
        options={{
          layout: "tabs",
          // The wallet row above has these. Link here would also ask again for the name, email and phone the app already holds.
          wallets: { applePay: "never", googlePay: "never", link: "never" },
          fields: { billingDetails: { name: "never", email: "never", phone: "never", address: "never" } },
        }}
      />
      {children}
      {/* The billing fields are hidden, so Stripe needs them here. */}
      <Button size="lg" className="min-h-12 w-full" disabled={!stripe || !ready || busy} onClick={() => void run(stripe, elements, { payment_method_data: { billing_details: { name, email, phone: phone ?? "", address } } })}>
        {busy ? "Paying" : payLabel}
      </Button>
    </>
  );
}
