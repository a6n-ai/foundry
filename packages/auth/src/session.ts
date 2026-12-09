import { cache } from "react";
import { Role, type RoleValue } from "@foundry/commons";

/** The slice of a Better Auth instance `createGetSession` needs. */
export interface SessionAuth {
  api: { getSession(ctx: { headers: Headers }): Promise<unknown> };
}

export interface AppSession {
  user: { id: string; role: RoleValue; email: string; platformRole: string | null };
  session: { activeOrganizationId: string | null };
}

export function createGetSession({ auth, headers, rethrow }: {
  auth: SessionAuth;
  /** The request's headers; throws or rejects when there is no request. */
  headers: () => Headers | Promise<Headers>;
  /** Required: called with any error from headers()/getSession before it counts as "no session". Rethrow the framework's control-flow errors here, or they are cached as "signed out". Pass `() => {}` only where there is none. */
  rethrow: (error: unknown) => void;
}): () => Promise<AppSession | null> {
  return cache(async (): Promise<AppSession | null> => {
    let s: { user?: unknown; session?: unknown } | null;
    try {
      s = (await auth.api.getSession({ headers: await headers() })) as typeof s;
    } catch (e) {
      rethrow(e);
      // Genuine no-request-context (tests, scripts) → treat as unauthenticated.
      return null;
    }
    if (!s?.user) return null;
    const u = s.user as { publicId?: string; id: string; role?: RoleValue; email?: string; platformRole?: string | null };
    // Better Auth returns `u.id` as the stringified internal bigint users.id (the adapter
    // maps onto our table with generateId:false), which must NEVER leave the server. We
    // expose `publicId` (usr_…) only. publicId is a NOT NULL column always surfaced as an
    // additionalField, so if it is somehow absent we fail closed (treat as no session)
    // rather than leak the bigint.
    if (!u.publicId) return null;
    const activeOrganizationId = (s.session as { activeOrganizationId?: string | null } | undefined)
      ?.activeOrganizationId ?? null;
    return {
      user: { id: u.publicId, role: u.role ?? Role.USER, email: u.email ?? "", platformRole: u.platformRole ?? null },
      session: { activeOrganizationId },
    };
  });
}
