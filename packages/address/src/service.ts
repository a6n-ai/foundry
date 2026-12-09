import { and, asc, desc, eq, isNull, ne, or, sql } from "drizzle-orm";
import type { PostgresJsTransaction } from "drizzle-orm/postgres-js";
import { ValidationError } from "@foundry/commons";
import type { Database } from "@foundry/database";
import {
  addressKey,
  defaultLabel,
  locationChanged,
  normalizeAddressInput,
  toSnapshot,
  type AddressInput,
  type AddressSnapshot,
  type SavedAddress,
} from "./rules";
import type { AddressTables, CustomerAddressRow } from "./schema";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AddressTx = PostgresJsTransaction<any, any>;

export type AuditEntry = {
  entity: string;
  entityPublicId: string;
  operation: "create" | "update" | "delete";
  changes: Record<string, unknown>;
};

export type AddressHooks = {
  /** After an address's fields change, inside the same tx. Throw to refuse the edit. */
  onUpdated?(a: { addressId: bigint; before: AddressSnapshot; after: AddressSnapshot }, tx: AddressTx): Promise<void>;
  /** Before an address is archived, inside the same tx: move editable users to the default. */
  onArchived?(
    a: { addressId: bigint; defaultAddressId: bigint | null; defaultSnapshot: AddressSnapshot | null },
    tx: AddressTx,
  ): Promise<void>;
  /**
   * The customer's default (account) address changed, inside the same tx: a different address
   * became the default (`fromAddressId` is the old one, null for a first address), or the default
   * itself was edited (`fromAddressId === toAddressId`). Apps move live plans and the profile with it.
   */
  onDefaultChanged?(
    a: { userId: bigint; fromAddressId: bigint | null; toAddressId: bigint; to: AddressSnapshot },
    tx: AddressTx,
  ): Promise<void>;
  /** Anything still editable points at it — blocks archiving the only address. */
  isInUse?(addressId: bigint, tx: AddressTx): Promise<boolean>;
};

export type AddressScope = { userId: bigint; orgId?: string | null };

export type AddressServiceDeps = {
  db: Database;
  tables: AddressTables;
  /** Stored coordinates — pass an AWS-only resolver (resolveAndPersist). Failure never blocks a save. */
  geocode?: (address: string) => Promise<{ lat: number; lng: number } | null>;
  currentUserId?: () => Promise<bigint | null>;
  audit?: (e: AuditEntry) => Promise<void>;
  hooks?: AddressHooks;
};

export function toSavedAddress(r: CustomerAddressRow): SavedAddress {
  return {
    publicId: r.publicId,
    label: r.label,
    fullName: r.fullName,
    addressLine: r.addressLine,
    addressUnit: r.addressUnit,
    city: r.city,
    province: r.province,
    postalCode: r.postalCode,
    deliveryInstructions: r.deliveryInstructions,
    isDefault: r.isDefault,
    lat: r.lat == null ? null : Number(r.lat),
    lng: r.lng == null ? null : Number(r.lng),
  };
}

export function createAddressService(deps: AddressServiceDeps) {
  const { db, hooks = {} } = deps;
  const t = deps.tables.customerAddresses;
  const actor = async () => (deps.currentUserId ? await deps.currentUserId() : null);
  const audit = async (e: AuditEntry) => {
    if (deps.audit) await deps.audit(e);
  };
  // The org's own rows plus shared (null-org) ones — the same visibility rule apps use elsewhere,
  // so an address saved without an org (e.g. guest checkout) is still usable on an org-scoped plan.
  const owned = (scope: AddressScope) =>
    and(
      eq(t.userId, scope.userId),
      isNull(t.archivedAt),
      scope.orgId ? or(eq(t.organizationId, scope.orgId), isNull(t.organizationId)) : undefined,
    );
  const geocode = async (s: AddressSnapshot) => {
    if (!deps.geocode) return null;
    return deps.geocode([s.addressLine, s.city, s.postalCode].join(", ")).catch(() => null);
  };
  const coords = (p: { lat: number; lng: number } | null) =>
    p ? { lat: p.lat.toFixed(6), lng: p.lng.toFixed(6) } : { lat: null, lng: null };

  async function liveLabels(scope: AddressScope, tx: AddressTx | Database, exceptId?: bigint) {
    const rows = await tx
      .select({ label: t.label })
      .from(t)
      .where(and(owned(scope), exceptId ? ne(t.id, exceptId) : undefined));
    return rows.map((r) => r.label);
  }

  async function getRow(scope: AddressScope, publicId: string, tx: AddressTx | Database = db): Promise<CustomerAddressRow> {
    const [row] = await tx.select().from(t).where(and(owned(scope), eq(t.publicId, publicId))).limit(1);
    if (!row) throw new ValidationError("Address not found");
    return row;
  }

  async function lockBook(tx: AddressTx, scope: AddressScope) {
    // Two-key form: apps take one-key locks on their own row ids, and a user id must not collide with those.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('foundry.address-book'), hashtext(${String(scope.userId)}))`);
  }

  async function findSame(scope: AddressScope, v: { addressLine: string; addressUnit: string | null; postalCode: string }, tx: AddressTx | Database, exceptId?: bigint) {
    const key = addressKey(v);
    const rows = await tx.select().from(t).where(and(owned(scope), exceptId ? ne(t.id, exceptId) : undefined));
    return rows.find((r) => addressKey(r) === key) ?? null;
  }

  async function assertLabelFree(scope: AddressScope, label: string, tx: AddressTx, exceptId?: bigint) {
    const taken = (await liveLabels(scope, tx, exceptId)).some((l) => l.toLowerCase() === label.toLowerCase());
    if (taken) throw new ValidationError(`You already have an address called "${label}"`);
  }

  async function create(
    scope: AddressScope,
    input: AddressInput,
    opts: {
      makeDefault?: boolean;
      tx?: AddressTx;
      /** Known point; `null` means "skip geocoding". Omit to geocode. */
      coords?: { lat: number; lng: number } | null;
      /**
       * The same place is already in the book. Default: refuse (someone adding an address by hand).
       * "reuse": return the saved one unchanged (checkout, a typed per-delivery address, imports).
       */
      ifExists?: "reuse";
    } = {},
  ): Promise<SavedAddress & { id: bigint }> {
    const v = normalizeAddressInput(input);
    if (opts.ifExists === "reuse") {
      const same = await findSame(scope, v, opts.tx ?? db);
      if (same) return { ...toSavedAddress(same), id: same.id };
    }
    // coords given → use them (checkout already geocoded); coords: null → store none, don't look up;
    // omitted → geocode here.
    const point = opts.coords !== undefined ? opts.coords : await geocode(v);
    const by = await actor();
    const run = async (tx: AddressTx) => {
      // Serialize per customer: two concurrent first addresses would otherwise both read an empty
      // book, both claim the default, and the second would hit customer_addresses_one_default.
      await lockBook(tx, scope);
      const same = await findSame(scope, v, tx);
      if (same) {
        if (opts.ifExists === "reuse") return { row: same, created: false };
        throw new ValidationError(`This address is already saved as "${same.label}"`);
      }
      const labels = await liveLabels(scope, tx);
      const isFirst = labels.length === 0;
      const label = v.label ?? defaultLabel(v, labels, isFirst);
      if (v.label) await assertLabelFree(scope, label, tx);
      const makeDefault = isFirst || opts.makeDefault === true;
      const [prevDefault] = makeDefault
        ? await tx.select({ id: t.id }).from(t).where(and(owned(scope), eq(t.isDefault, true))).limit(1)
        : [];
      if (makeDefault) {
        await tx
          .update(t)
          .set({ isDefault: false, updatedAt: Date.now(), updatedBy: by })
          .where(and(owned(scope), eq(t.isDefault, true)));
      }
      const [row] = await tx
        .insert(t)
        .values({
          ...v,
          label,
          ...coords(point),
          userId: scope.userId,
          organizationId: scope.orgId ?? null,
          isDefault: makeDefault,
          createdBy: by,
          updatedBy: by,
        })
        .returning();
      if (makeDefault) {
        await hooks.onDefaultChanged?.({ userId: scope.userId, fromAddressId: prevDefault?.id ?? null, toAddressId: row!.id, to: toSnapshot(row!) }, tx);
      }
      return { row: row!, created: true };
    };
    const { row, created } = opts.tx ? await run(opts.tx) : await db.transaction(run);
    if (created) await audit({ entity: "customer_addresses", entityPublicId: row.publicId, operation: "create", changes: { ...v, label: row.label } });
    return { ...toSavedAddress(row), id: row.id };
  }

  return {
    getRow,
    create,

    async list(scope: AddressScope): Promise<SavedAddress[]> {
      const rows = await db.select().from(t).where(owned(scope)).orderBy(desc(t.isDefault), asc(t.label));
      return rows.map(toSavedAddress);
    },

    async update(scope: AddressScope, publicId: string, input: AddressInput): Promise<SavedAddress> {
      const v = normalizeAddressInput(input);
      const by = await actor();
      // Geocode before the transaction, as create does: no network call while the book lock is held.
      const target = toSnapshot(v);
      const first = await getRow(scope, publicId);
      // Already at the target: reuse its point, in case another edit moves the row before the lock.
      const point = locationChanged(toSnapshot(first), target)
        ? await geocode(target)
        : first.lat == null || first.lng == null ? null : { lat: Number(first.lat), lng: Number(first.lng) };
      const row = await db.transaction(async (tx) => {
        await lockBook(tx, scope);
        const before = await getRow(scope, publicId, tx);
        // Forms without a province field omit it; only an explicit null clears it. A new first
        // postal letter can mean another province, so the old one is not carried over then.
        if (input.province === undefined && v.postalCode[0] === before.postalCode[0]) v.province = before.province;
        const same = await findSame(scope, v, tx, before.id);
        if (same) throw new ValidationError(`This address is already saved as "${same.label}"`);
        const label = v.label ?? before.label;
        if (label.toLowerCase() !== before.label.toLowerCase()) await assertLabelFree(scope, label, tx, before.id);
        const beforeSnap = toSnapshot(before);
        const afterSnap = toSnapshot(v);
        const moved = locationChanged(beforeSnap, afterSnap);
        const [updated] = await tx
          .update(t)
          .set({ ...v, label, ...(moved ? coords(point) : {}), updatedAt: Date.now(), updatedBy: by })
          .where(eq(t.id, before.id))
          .returning();
        await hooks.onUpdated?.({ addressId: before.id, before: beforeSnap, after: afterSnap }, tx);
        if (updated!.isDefault) {
          await hooks.onDefaultChanged?.({ userId: scope.userId, fromAddressId: before.id, toAddressId: before.id, to: afterSnap }, tx);
        }
        return updated!;
      });
      await audit({ entity: "customer_addresses", entityPublicId: publicId, operation: "update", changes: { ...v } });
      return toSavedAddress(row);
    },

    async setDefault(scope: AddressScope, publicId: string): Promise<void> {
      const by = await actor();
      await db.transaction(async (tx) => {
        await lockBook(tx, scope);
        const row = await getRow(scope, publicId, tx);
        if (row.isDefault) return;
        const [prev] = await tx.select({ id: t.id }).from(t).where(and(owned(scope), eq(t.isDefault, true))).limit(1);
        await tx
          .update(t)
          .set({ isDefault: false, updatedAt: Date.now(), updatedBy: by })
          .where(and(owned(scope), eq(t.isDefault, true)));
        await tx.update(t).set({ isDefault: true, updatedAt: Date.now(), updatedBy: by }).where(eq(t.id, row.id));
        await hooks.onDefaultChanged?.({ userId: scope.userId, fromAddressId: prev?.id ?? null, toAddressId: row.id, to: toSnapshot(row) }, tx);
      });
      await audit({ entity: "customer_addresses", entityPublicId: publicId, operation: "update", changes: { isDefault: true } });
    },

    async archive(scope: AddressScope, publicId: string): Promise<{ movedToDefault: boolean }> {
      const by = await actor();
      const result = await db.transaction(async (tx) => {
        const row = await getRow(scope, publicId, tx);
        if (row.isDefault) {
          const others = await liveLabels(scope, tx, row.id);
          if (others.length > 0) throw new ValidationError("Make another address the default first");
          if (await hooks.isInUse?.(row.id, tx)) {
            throw new ValidationError("Upcoming deliveries still use this address — add another address first");
          }
        } else {
          const [def] = await tx.select().from(t).where(and(owned(scope), eq(t.isDefault, true))).limit(1);
          await hooks.onArchived?.(
            { addressId: row.id, defaultAddressId: def?.id ?? null, defaultSnapshot: def ? toSnapshot(def) : null },
            tx,
          );
        }
        await tx
          .update(t)
          .set({ archivedAt: Date.now(), isDefault: false, updatedAt: Date.now(), updatedBy: by })
          .where(eq(t.id, row.id));
        return { movedToDefault: !row.isDefault };
      });
      await audit({ entity: "customer_addresses", entityPublicId: publicId, operation: "delete", changes: {} });
      return result;
    },
  };
}

export type AddressService = ReturnType<typeof createAddressService>;
