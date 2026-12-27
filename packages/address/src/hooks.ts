"use client";

import { showError } from "@foundry/ui/toast";
import { useState } from "react";
import type { AddressInput, SavedAddress } from "./rules";

export type AddressBookActions = {
  create(input: AddressInput): Promise<SavedAddress>;
  update(publicId: string, input: AddressInput): Promise<SavedAddress>;
  setDefault(publicId: string): Promise<void>;
  archive(publicId: string): Promise<{ movedToDefault: boolean }>;
};

const sortBook = (list: SavedAddress[]) =>
  [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.label.localeCompare(b.label));

/** Saved-address list with optimistic default switching; server errors roll back and show as a toast. */
export function useAddressBook({ initial, actions }: { initial: SavedAddress[]; actions: AddressBookActions }) {
  const [addresses, setAddresses] = useState(() => sortBook(initial));
  const [pending, setPending] = useState(false);

  async function run(work: () => Promise<void>, rollback?: SavedAddress[]): Promise<boolean> {
    setPending(true);
    try {
      await work();
      return true;
    } catch (err) {
      if (rollback) setAddresses(rollback);
      showError(err instanceof Error ? err.message : "Something went wrong");
      return false;
    } finally {
      setPending(false);
    }
  }

  return {
    addresses,
    pending,
    create: (input: AddressInput) =>
      run(async () => {
        const saved = await actions.create(input);
        setAddresses((list) => sortBook([...list.map((a) => (saved.isDefault ? { ...a, isDefault: false } : a)), saved]));
      }),
    update: (publicId: string, input: AddressInput) =>
      run(async () => {
        const saved = await actions.update(publicId, input);
        setAddresses((list) => sortBook(list.map((a) => (a.publicId === publicId ? saved : a))));
      }),
    setDefault: (publicId: string) => {
      const before = addresses;
      setAddresses(sortBook(addresses.map((a) => ({ ...a, isDefault: a.publicId === publicId }))));
      return run(() => actions.setDefault(publicId), before);
    },
    archive: (publicId: string) =>
      run(async () => {
        await actions.archive(publicId);
        setAddresses((list) => list.filter((a) => a.publicId !== publicId));
      }),
  };
}
