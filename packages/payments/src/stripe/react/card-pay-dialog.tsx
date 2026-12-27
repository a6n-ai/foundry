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
import { AlertCircle, CreditCard, Loader2, Lock, Wallet } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { preconnect } from "react-dom";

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

type ChargeProps = {
  publishableKey: string;
  amountCents: number;
  currency: string;
  appearance?: Appearance;
  /** Set when the server charges with a Stripe customer, which keeps the card. The two must agree or Stripe refuses the charge. */
  saveCard?: boolean;
  /** Charges the token on the server. The amount is the server's own, never one sent from here. */
  pay: (confirmationTokenId: string) => Promise<CardPayResult>;
  /** Asks the server where the payment stands after the bank step. */
  afterAction: () => Promise<"paid" | "processing">;
  onDone: (outcome: "paid" | "processing") => void;
};
type Props = ChargeProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill: CardPrefill;
  payLabel: string;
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

/** Starts Stripe.js early, so the card fields are nearly ready when the popup opens. Pass null while card payment is not on offer. */
export function useWarmStripe(key: string | null | undefined) {
  if (key) {
    preconnect("https://js.stripe.com");
    preconnect("https://api.stripe.com");
  }
  useEffect(() => {
    // The popup reports a failed load; here it only means no head start.
    if (key) stripeFor(key).catch(() => {});
  }, [key]);
}

function paymentOptions({ amountCents, currency, saveCard }: Pick<ChargeProps, "amountCents" | "currency" | "saveCard">) {
  return { mode: "payment" as const, amount: amountCents, currency: currency.toLowerCase(), ...(saveCard ? { setupFutureUsage: "off_session" as const } : {}) };
}

type TokenParams = NonNullable<Parameters<Stripe["createConfirmationToken"]>[0]["params"]>;
type Charge = (stripe: Stripe | null, elements: StripeElements | null, params?: TokenParams) => Promise<void>;
type Card = { stripe: Stripe; elements: StripeElements };

/** Turns what the customer entered into one charge, once, however often they press. */
function useCharge({ pay, afterAction, onDone }: Pick<ChargeProps, "pay" | "afterAction" | "onDone">) {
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
    }
  };

  return { busy, error, setError, run };
}

function PayError({ message, busy, onRetry }: { message: string; busy: boolean; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center gap-2.5 rounded-lg border border-destructive/30 bg-destructive/4 px-3 py-2.5 text-sm">
      <AlertCircle aria-hidden className="size-4 shrink-0 text-destructive" />
      <p className="min-w-0 flex-1 text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button variant="ghost" disabled={busy} onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}

/** The card popup every client shares: Stripe's card fields and one pay button. The device's wallets sit on the page, in `ExpressPay`. The app supplies the charge behind it. */
export function CardPayDialog({ open, onOpenChange, publishableKey, prefill, payLabel, pay, afterAction, onDone, children, ...look }: Props) {
  useWarmStripe(publishableKey);
  const { busy, error, setError, run } = useCharge({ pay, afterAction, onDone });
  /** The card fields once they can take a payment. */
  const [card, setCard] = useState<Card | null>(null);
  useEffect(() => {
    if (open) return;
    setError(null);
    setCard(null);
  }, [open, setError]);

  const { name, email, phone, address } = prefill;
  // The billing fields are hidden, so Stripe needs them here.
  const payNow = card ? () => void run(card.stripe, card.elements, { payment_method_data: { billing_details: { name, email, phone: phone ?? "", address } } }) : undefined;
  return (
    <ResponsiveDialog
      open={open}
      // Closing mid-charge would hide the result of a payment that may still go through.
      onOpenChange={(next) => !busy && onOpenChange(next)}
      direction="bottom"
      title="Pay by card"
      description="Your card is entered securely with Stripe."
      footer={
        open ? (
          <Button size="lg" className="min-h-12 rounded-full px-6 font-semibold" disabled={!payNow || busy} aria-busy={busy || undefined} onClick={payNow}>
            {busy ? <Loader2 aria-hidden className="animate-spin" /> : null}
            {payLabel}
          </Button>
        ) : null
      }
    >
      {open ? (
        <CardForm {...look} publishableKey={publishableKey} onCard={setCard} onLoadError={() => setError("The card form could not load. Close it and try again.")}>
          {children}
          {error ? <PayError message={error} busy={busy} onRetry={payNow} /> : null}
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Lock aria-hidden className="size-3.5" />
            Secured by Stripe
            <CreditCard aria-hidden className="size-3.5" />
            <Wallet aria-hidden className="size-3.5" />
          </p>
        </CardForm>
      ) : null}
    </ResponsiveDialog>
  );
}

type FormProps = Pick<Props, "publishableKey" | "amountCents" | "currency" | "appearance" | "saveCard" | "children"> & { onCard: (card: Card) => void; onLoadError: () => void };

function CardForm({ publishableKey, amountCents, currency, saveCard, appearance, onCard, onLoadError, children }: FormProps) {
  // Held for this opening: Elements refuses a new promise, and a failed load is forgotten so the next opening can retry.
  const [stripe] = useState(() => stripeFor(publishableKey));
  const [failed, setFailed] = useState(false);
  const fail = useRef(() => {});
  fail.current = () => {
    setFailed(true);
    onLoadError();
  };
  useEffect(() => {
    let live = true;
    stripe.catch(() => live && fail.current());
    return () => {
      live = false;
    };
  }, [stripe]);
  return (
    <div className="flex flex-col gap-4 pt-1">
      {failed ? null : (
        <Elements stripe={stripe} options={{ ...paymentOptions({ amountCents, currency, saveCard }), appearance }}>
          <Fields onCard={onCard} onLoadError={() => fail.current()} />
        </Elements>
      )}
      {children}
    </div>
  );
}

/** Apple Pay, Google Pay or Link on the page itself, whichever this device and the Stripe account offer. Nothing shows when none does. */
export function ExpressPay({ publishableKey, amountCents, currency, saveCard, appearance, ...charge }: ChargeProps & { disabled?: boolean }) {
  const [stripe] = useState(() => stripeFor(publishableKey));
  return (
    // Its own Elements: the round wallet corners must not reach the card fields, and a wallet payment never asks for them.
    <Elements stripe={stripe} options={{ ...paymentOptions({ amountCents, currency, saveCard }), appearance: { ...appearance, variables: { ...appearance?.variables, borderRadius: "999px" } } }}>
      <Wallets {...charge} loading={stripe} />
    </Elements>
  );
}

function Wallets({ loading, disabled = false, ...charge }: Pick<ChargeProps, "pay" | "afterAction" | "onDone"> & { disabled?: boolean; loading: Promise<Stripe | null> }) {
  const stripe = useStripe();
  const elements = useElements();
  const { busy, error, run } = useCharge(charge);
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");
  useEffect(() => {
    let live = true;
    loading.catch(() => live && setState("none"));
    return () => {
      live = false;
    };
  }, [loading]);
  return (
    <div className={state === "none" ? "hidden" : "flex flex-col gap-3"}>
      {/* The slot holds the button's height while Stripe loads. */}
      <div className="relative min-h-12">
        {state === "loading" ? <Skeleton className="absolute inset-0 rounded-full" /> : null}
        <div inert={busy || disabled || state !== "ready"} className={cn("transition-opacity duration-200", state !== "ready" ? "opacity-0" : (busy || disabled) && "opacity-50")}>
          <ExpressCheckoutElement
            options={{ buttonHeight: 48 }}
            onReady={(e) => setState(e.availablePaymentMethods ? "ready" : "none")}
            onLoadError={() => setState("none")}
            onConfirm={() => run(stripe, elements)}
          />
        </div>
      </div>
      {error ? <PayError message={error} busy={busy} /> : null}
    </div>
  );
}

/** The skeleton covers the fields until they can be typed in. It holds the finished form's height, as Stripe's own placeholder is taller and would make the popup jump. */
function Fields({ onCard, onLoadError }: { onCard: (card: Card) => void; onLoadError: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready && stripe && elements) onCard({ stripe, elements });
  }, [ready, stripe, elements, onCard]);
  // Stripe shrinks its frame for a moment after it is ready; the height is let go once that is over, so errors can still make it grow.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setSettled(true), 600);
    return () => clearTimeout(t);
  }, [ready]);
  return (
    <div className={cn("relative", !settled && "h-37 overflow-hidden")}>
      {ready ? null : <Skeleton className="absolute inset-0" />}
      <div inert={!ready} className={cn("transition-opacity duration-200", !ready && "opacity-0")}>
        <PaymentElement
          onReady={() => setReady(true)}
          onLoadError={onLoadError}
          options={{
            layout: "tabs",
            // The `ExpressPay` on the page has these. Link here would also ask again for the name, email and phone the app already holds.
            wallets: { applePay: "never", googlePay: "never", link: "never" },
            fields: { billingDetails: { name: "never", email: "never", phone: "never", address: "never" } },
          }}
        />
      </div>
    </div>
  );
}
