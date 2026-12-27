// @vitest-environment jsdom
import { toast } from "@foundry/ui/toast";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const stripe = vi.hoisted(() => ({ createConfirmationToken: vi.fn(), handleNextAction: vi.fn() }));
const elements = vi.hoisted(() => ({ submit: vi.fn() }));
const wallets = vi.hoisted(() => ({ available: undefined as object | undefined }));
const fields = vi.hoisted(() => ({ ready: true }));

vi.mock("@stripe/stripe-js/pure", () => ({ loadStripe: vi.fn(async () => stripe) }));
vi.mock("@stripe/react-stripe-js", async () => {
  const { useEffect } = await import("react");
  return {
    Elements: ({ children }: { children: ReactNode }) => children,
    useStripe: () => stripe,
    useElements: () => elements,
    ExpressCheckoutElement: ({ onReady, onConfirm }: { onReady: (e: object) => void; onConfirm: () => void }) => {
      // biome-ignore lint/correctness/useExhaustiveDependencies: ready once, like the real element
      useEffect(() => onReady({ availablePaymentMethods: wallets.available }), []);
      return (
        <button type="button" onClick={onConfirm}>
          Wallet
        </button>
      );
    },
    PaymentElement: ({ onReady }: { onReady: () => void }) => {
      // biome-ignore lint/correctness/useExhaustiveDependencies: ready once, like the real element
      useEffect(() => {
        if (fields.ready) onReady();
      }, []);
      return null;
    },
  };
});
vi.mock("@foundry/design-system", () => ({
  ResponsiveDialog: ({ open, onOpenChange, title, footer, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; footer?: ReactNode; children: ReactNode }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        <button type="button" onClick={() => onOpenChange(false)}>
          Close
        </button>
        {children}
        {footer}
      </div>
    ) : null,
}));

import { loadStripe } from "@stripe/stripe-js/pure";
import { CardPayDialog, ExpressPay, type CardPayResult } from "../card-pay-dialog";

const prefill = { name: "Asha", email: "asha@x.io", phone: null, address: { line1: "1 St", line2: "", city: "Dubai", state: "", postal_code: "", country: "AE" } };

function setup(pay: (id: string) => Promise<CardPayResult>, afterAction: () => Promise<"paid" | "processing"> = async () => "paid") {
  const onDone = vi.fn();
  const onOpenChange = vi.fn();
  render(<CardPayDialog open onOpenChange={onOpenChange} publishableKey="pk_test_x" amountCents={32000} currency="AED" prefill={prefill} payLabel="Pay AED 320" pay={pay} afterAction={afterAction} onDone={onDone} />);
  return { onDone, onOpenChange, payButton: screen.getByRole("button", { name: "Pay AED 320" }) };
}

beforeEach(() => {
  elements.submit.mockResolvedValue({});
  stripe.createConfirmationToken.mockResolvedValue({ confirmationToken: { id: "ctoken_1" } });
  stripe.handleNextAction.mockResolvedValue({});
});
afterEach(() => {
  toast.dismiss();
  cleanup();
  vi.clearAllMocks();
});

test("charges the token once, however often the button is pressed", async () => {
  const pay = vi.fn(async (): Promise<CardPayResult> => ({ kind: "paid" }));
  const { onDone, payButton } = setup(pay);
  fireEvent.click(payButton);
  fireEvent.click(payButton);
  await waitFor(() => expect(onDone).toHaveBeenCalledWith("paid"));
  expect(pay).toHaveBeenCalledTimes(1);
  expect(pay).toHaveBeenCalledWith("ctoken_1");
});

test("a declined card shows the reason and is not done", async () => {
  const { onDone, payButton } = setup(async () => ({ kind: "failed", message: "Your card was declined." }));
  fireEvent.click(payButton);
  await waitFor(() => expect(toast.toasts()[0]?.title).toContain("Your card was declined."));
  expect(onDone).not.toHaveBeenCalled();
});

test("a refused bank step is an error; a passed one with no answer is processing, never unpaid", async () => {
  const needsBank = async (): Promise<CardPayResult> => ({ kind: "requires_action", clientSecret: "pi_secret" });
  stripe.handleNextAction.mockResolvedValueOnce({ error: { message: "Not approved" } });
  const { onDone, payButton } = setup(needsBank, () => Promise.reject(new Error("offline")));
  fireEvent.click(payButton);
  await waitFor(() => expect(toast.toasts()[0]?.title).toContain("Not approved"));
  expect(onDone).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Pay AED 320" }));
  await waitFor(() => expect(onDone).toHaveBeenCalledWith("processing"));
});

test("the popup cannot be closed while the charge runs", async () => {
  let finish: (r: CardPayResult) => void = () => {};
  const { onDone, onOpenChange, payButton } = setup(() => new Promise((resolve) => (finish = resolve)));
  fireEvent.click(payButton);
  await waitFor(() => expect(payButton.getAttribute("aria-busy")).toBe("true"));
  expect(payButton.querySelector(".animate-spin")).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onOpenChange).not.toHaveBeenCalled();
  finish({ kind: "paid" });
  await waitFor(() => expect(onDone).toHaveBeenCalled());
});

function setupWallet(pay: () => Promise<CardPayResult>) {
  const onDone = vi.fn();
  const { container } = render(<ExpressPay publishableKey="pk_test_x" amountCents={32000} currency="AED" pay={pay} afterAction={async () => "paid"} onDone={onDone} />);
  return { onDone, row: container.firstElementChild };
}

test("a wallet pays without the card form's billing details", async () => {
  wallets.available = { link: true };
  const { onDone } = setupWallet(async () => ({ kind: "paid" }));
  fireEvent.click(screen.getByRole("button", { name: "Wallet" }));
  await waitFor(() => expect(onDone).toHaveBeenCalledWith("paid"));
  expect(stripe.createConfirmationToken).toHaveBeenCalledWith({ elements });
  wallets.available = undefined;
});

test("the wallet row is hidden on a device with none, and never sits in the popup", () => {
  expect(setupWallet(async () => ({ kind: "paid" })).row?.className).toBe("hidden");
  cleanup();
  setup(async () => ({ kind: "paid" }));
  expect(screen.queryByRole("button", { name: "Wallet" })).toBeNull();
});

test("a skeleton covers the card fields, and paying waits, until they are ready", () => {
  fields.ready = false;
  const { payButton } = setup(async () => ({ kind: "paid" }));
  expect(document.querySelectorAll("[data-slot=skeleton]")).toHaveLength(1);
  expect((payButton as HTMLButtonElement).disabled).toBe(true);
  cleanup();
  fields.ready = true;
  const again = setup(async () => ({ kind: "paid" }));
  expect(document.querySelector("[data-slot=skeleton]")).toBeNull();
  expect((again.payButton as HTMLButtonElement).disabled).toBe(false);
});

test("Stripe starts loading before the popup opens", () => {
  render(<CardPayDialog open={false} onOpenChange={() => {}} publishableKey="pk_test_warm" amountCents={100} currency="AED" prefill={prefill} payLabel="Pay" pay={async () => ({ kind: "paid" })} afterAction={async () => "paid"} onDone={() => {}} />);
  expect(loadStripe).toHaveBeenCalledWith("pk_test_warm", { developerTools: { assistant: { enabled: false } } });
});

test("when Stripe cannot load, the skeleton gives way to the reason", async () => {
  fields.ready = false;
  vi.mocked(loadStripe).mockRejectedValue(new Error("blocked"));
  render(<CardPayDialog open onOpenChange={() => {}} publishableKey="pk_test_blocked" amountCents={100} currency="AED" prefill={prefill} payLabel="Pay" pay={async () => ({ kind: "paid" })} afterAction={async () => "paid"} onDone={() => {}} />);
  await waitFor(() => expect(toast.toasts()[0]?.title).toContain("could not load"));
  expect(screen.getByText(/could not load/)).toBeTruthy();
  expect(document.querySelector("[data-slot=skeleton]")).toBeNull();
  fields.ready = true;
});
