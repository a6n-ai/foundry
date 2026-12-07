import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins/email-otp";
import { organization } from "better-auth/plugins/organization";
import { tanstackStartCookies } from "better-auth/tanstack-start";

export type WorkerAuthStore = {
  statusByEmail(email: string): Promise<string | null>;
  statusById(userId: string): Promise<string | null>;
  newestOrganizationId(userId: string): Promise<string | null>;
  markPasswordSet(userId: string): Promise<void>;
  touchSignIn(userId: string): Promise<void>;
};

// Better Auth's own union, so the app can word each mail for what the code does.
export type OtpType = Parameters<Parameters<typeof emailOTP>[0]["sendVerificationOTP"]>[0]["type"];

export type WorkerAuthInput = {
  appName: string;
  secret: string | undefined;
  baseURL: string | undefined;
  database: BetterAuthOptions["database"];
  store: WorkerAuthStore;
  generateId: (model: string) => string;
  ipAddressHeaders: string[];
  waitUntil: (p: Promise<unknown>) => void;
  sendCode: (email: string, otp: string, type: OtpType) => Promise<void>;
  organization: Parameters<typeof organization>[0];
  plugins?: BetterAuthPlugin[];
};

// Organisation changes run through the console's server functions (their own permission checks and guards, such as
// the last owner). Over HTTP only list (your own organisations), set-active and has-permission stay open.
const ORG_DISABLED_PATHS = [
  "create", "delete", "update", "invite-member", "accept-invitation", "reject-invitation", "cancel-invitation",
  "get-invitation", "list-invitations", "list-user-invitations", "leave", "remove-member", "update-member-role",
  "create-role", "update-role", "delete-role", "create-team", "update-team", "remove-team", "add-team-member",
  "remove-team-member", "check-slug",
  // Reads as well: list-members and friends return every member's email past the console's own gates.
  "list-members", "get-full-organization", "get-organization", "list-teams", "list-team-members", "list-user-teams",
  "list-roles", "get-role", "get-active-member", "get-active-member-role", "set-active-team",
].map((p) => `/organization/${p}`);

// Routes that take an email and can mint a session or write a credential.
const GUARDED_PATHS = new Set([
  "/sign-in/email",
  "/sign-in/email-otp",
  "/email-otp/check-verification-otp",
  "/email-otp/verify-email",
  "/email-otp/request-password-reset",
  "/forget-password/email-otp",
  "/email-otp/reset-password",
]);

const TEN_MIN_S = 600;
const otpRule = { window: TEN_MIN_S, max: 5 };

export function workerAuthOptions(input: WorkerAuthInput) {
  const { secret, baseURL, store } = input;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is missing");
  if (!baseURL) throw new Error("BETTER_AUTH_URL is missing");
  const isRemoved = async (email: string) => {
    const status = await store.statusByEmail(email.toLowerCase());
    return status !== null && status !== "active";
  };
  return {
    appName: input.appName,
    secret,
    baseURL,
    trustedOrigins: [baseURL],
    disabledPaths: ORG_DISABLED_PATHS,
    // The adapter's `transaction` option is left at its default (off): D1 has no interactive transactions.
    database: input.database,
    user: {
      additionalFields: {
        status: { type: "string", defaultValue: "active", input: false },
        passwordSet: { type: "boolean", defaultValue: false, input: false },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      // Matches the seed's owner-password rule.
      minPasswordLength: 12,
      // A reset is often a response to a leaked password, so it signs every device out.
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: async ({ user }) => {
        await store.markPasswordSet(user.id);
      },
    },
    // Session cookie cache stays off so a removed user loses access on the next request.
    session: { cookieCache: { enabled: false }, freshAge: 3600 },
    advanced: {
      // The mail send runs after the response, so a known address costs the same time as an unknown one.
      backgroundTasks: { handler: (promise) => input.waitUntil(promise) },
      useSecureCookies: baseURL.startsWith("https://"),
      ipAddress: { ipAddressHeaders: input.ipAddressHeaders },
      database: { generateId: ({ model }) => input.generateId(model) },
    },
    // Workers have no shared memory, so limits live in D1.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/get-session": false,
        "/email-otp/send-verification-otp": otpRule,
        "/sign-in/email-otp": otpRule,
        "/email-otp/request-password-reset": otpRule,
        "/email-otp/reset-password": otpRule,
        "/sign-in/email": { window: TEN_MIN_S, max: 10 },
      },
    },
    hooks: {
      // A removed user must not mint a session or write a credential through any email route, and must answer
      // exactly like an unknown email: the request carries on with an address that cannot exist.
      // Normalise exactly like Better Auth (lowercase, no trim): a padded email must fail its validation the same way.
      before: createAuthMiddleware(async (ctx) => {
        if (!GUARDED_PATHS.has(ctx.path)) return;
        const email = (ctx.body as { email?: unknown } | undefined)?.email;
        if (typeof email !== "string") return;
        if (await isRemoved(email)) return { context: { body: { ...(ctx.body as object), email: `${crypto.randomUUID()}@removed.invalid` } } };
      }),
    },
    databaseHooks: {
      session: {
        create: {
          // Starts every session in the person's most recent organisation; the switcher changes it later.
          before: async (session) => {
            if ((await store.statusById(session.userId)) !== "active") throw new APIError("FORBIDDEN", { message: "account not active" });
            return { data: { ...session, activeOrganizationId: await store.newestOrganizationId(session.userId) } };
          },
          // Kept on the user row: sessions are deleted on sign-out and expiry, so they cannot answer "last sign-in".
          after: async (session) => {
            await store.touchSignIn(session.userId);
          },
        },
      },
    },
    plugins: [
      organization({ ...input.organization, allowUserToCreateOrganization: false }),
      emailOTP({
        disableSignUp: true,
        // Resolved at send time so a missing Relay binding never breaks password sign-in.
        sendVerificationOTP: async ({ email, otp, type }) => {
          // Silent for removed users: no code, and no difference a caller can observe.
          if (await isRemoved(email)) return;
          await input.sendCode(email, otp, type);
        },
      }),
      ...(input.plugins ?? []),
      tanstackStartCookies(),
    ],
  } satisfies BetterAuthOptions;
}
