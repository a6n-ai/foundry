// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const stripe = vi.hoisted(() => ({ createConfirmationToken: vi.fn(), handleNextAction: vi.fn() }));
const elements = vi.hoisted(() => ({ submit: vi.fn() }));
const wallets = vi.hoisted(() => ({ available: undefined as object | undefined }));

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
      useEffect(() => onReady(), []);
      return null;
    },
  };
});
vi.mock("@foundry/design-system", () => ({
  ResponsiveDialog: ({ open, onOpenChange, title, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        <button type="button" onClick={() => onOpenChange(false)}>
          Close
        </button>
        {children}
      </div>
    ) : null,
}));

import { CardPayDialog, type CardPayResult } from "../card-pay-dialog";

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
  expect((await screen.findByRole("alert")).textContent).toBe("Your card was declined.");
  expect(onDone).not.toHaveBeenCalled();
});

test("a refused bank step is an error; a passed one with no answer is processing, never unpaid", async () => {
  const needsBank = async (): Promise<CardPayResult> => ({ kind: "requires_action", clientSecret: "pi_secret" });
  stripe.handleNextAction.mockResolvedValueOnce({ error: { message: "Not approved" } });
  const { onDone, payButton } = setup(needsBank, () => Promise.reject(new Error("offline")));
  fireEvent.click(payButton);
  expect((await screen.findByRole("alert")).textContent).toBe("Not approved");
  expect(onDone).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Pay AED 320" }));
  await waitFor(() => expect(onDone).toHaveBeenCalledWith("processing"));
});

test("the popup cannot be closed while the charge runs", async () => {
  let finish: (r: CardPayResult) => void = () => {};
  const { onDone, onOpenChange, payButton } = setup(() => new Promise((resolve) => (finish = resolve)));
  fireEvent.click(payButton);
  await screen.findByRole("button", { name: "Paying" });
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onOpenChange).not.toHaveBeenCalled();
  finish({ kind: "paid" });
  await waitFor(() => expect(onDone).toHaveBeenCalled());
});

test("a wallet pays without the card form's billing details", async () => {
  wallets.available = { link: true };
  const pay = vi.fn(async (): Promise<CardPayResult> => ({ kind: "paid" }));
  const { onDone } = setup(pay);
  fireEvent.click(screen.getByRole("button", { name: "Wallet" }));
  await waitFor(() => expect(onDone).toHaveBeenCalledWith("paid"));
  expect(stripe.createConfirmationToken).toHaveBeenCalledWith({ elements });
  wallets.available = undefined;
});

test("the wallet row is hidden on a device with none", () => {
  setup(async () => ({ kind: "paid" }));
  expect(screen.getByText("or pay by card").parentElement?.className).toBe("hidden");
});
