"use client";

import * as React from "react";
import { toast } from "@foundry/ui/toast";
import { errorText as defaultErrorText } from "./error-text";
import { SectionCard } from "@foundry/design-system";
import { Button } from "@foundry/ui/button";
import { NumberField } from "./fields";

export function WalletCapForm({
  current,
  onSave,
  errorText = defaultErrorText,
}: {
  current: number | null;
  onSave: (input: { maxWalletBalance: number | null }) => Promise<void>;
  /** Copy for a failed save. The default shows only errors marked as user-facing. */
  errorText?: (err: unknown) => string;
}) {
  const [pending, start] = React.useTransition();
  const [cap, setCap] = React.useState(current !== null ? String(current) : "");

  const save = () => {
    const trimmed = cap.trim();
    const n = trimmed === "" ? null : parseInt(trimmed, 10);
    if (n !== null && (!Number.isFinite(n) || n <= 0)) {
      toast.error("Max wallet balance must be a positive integer, or blank for unlimited");
      return;
    }
    start(async () => {
      try {
        await onSave({ maxWalletBalance: n });
        toast.success(
          n === null
            ? "Wallet cap cleared — balances are now unlimited"
            : `Wallet cap saved — no wallet can hold more than ${n.toLocaleString()} coins`,
        );
      } catch (e) {
        console.error(e);
        toast.error(errorText(e));
      }
    });
  };

  return (
    <SectionCard
      title="Wallet balance cap"
      subtitle="Maximum coins any single wallet can hold. New awards that would push a wallet over this cap are blocked entirely, not partially applied. Leave blank for unlimited."
    >
      <div className="grid max-w-sm gap-4">
        <NumberField
          id="wallet-cap-value"
          label="Max wallet balance (coins)"
          min={1}
          step={1}
          value={cap}
          onChange={setCap}
          placeholder="Unlimited"
        />
        <Button onClick={save} disabled={pending} className="w-fit">
          Save cap
        </Button>
      </div>
    </SectionCard>
  );
}
