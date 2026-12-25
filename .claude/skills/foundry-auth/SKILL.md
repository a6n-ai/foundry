---
name: foundry-auth
description: >
  Configure Better Auth 1.7 with @foundry/auth and @foundry/auth-ui in a
  TanStack Start consumer on Cloudflare Workers. Use when wiring login, email
  OTP, invites, permissions, workerAuthOptions, createAccessControl, CrmShell
  auth, ChangePasswordForm, ForgotPasswordForm, CodeOtp, disableSignUp,
  passwordSet, or beforeLoad session gates.
---

# Foundry auth

`@foundry/auth` is server helpers. `@foundry/auth-ui` is client forms. Better Auth
(version: workspace catalog; peer of `@foundry/auth` and `@foundry/auth-ui`)
owns sessions. The app installs `better-auth` once. Do not reimplement
password/email/OTP screens.

## `@foundry/auth` exports

| Export | Use |
|---|---|
| `workerAuthOptions` (from `@foundry/auth/tanstack`) | Complete Better Auth options for a D1 Worker app with organizations |
| `baseStatement`, `createAccessControl` | App `permissions.ts` |
| `createPermissionGuards` / `createRoleGuards` | Server functions; inject app `getSession` |
| `authAuditAction` | Map Better Auth paths → audit labels |
| `hashPassword` / `verifyPassword` | Credential helpers |
| `assertHierarchyDepth`, `resolveVisibleOrgIds` | Org tree |

App `permissions.ts` spreads `baseStatement` (Better Auth `user`/`session` plus
CRM `settings`/`audit`) and adds app resources. `admin` plugin gets `ac` + `roles`.
New code uses `requirePermission({ resource: ["action"] })`. Do not mount
ban/unban, `removeUser`, or impersonation unless the app has an audit story.

## Better Auth server config

A new D1 app starts from `workerAuthOptions` (example:
`realm/apps/gharka/src/lib/auth/index.ts`). It already applies the rules below.
A Postgres app configures them by hand (example:
`realm/apps/xplorers/lib/auth/index.ts`).

- `appName` set. Plugins from **dedicated** paths:
  `better-auth/plugins/email-otp`, `.../admin`, `.../organization` (tree-shake).
- Client: `better-auth/react` + `emailOTPClient` from `better-auth/client/plugins`.
- `advanced.ipAddress.ipAddressHeaders: ["cf-connecting-ip"]`, which Cloudflare
  sets — do not trust `x-forwarded-for`’s leftmost token.
- `rateLimit.storage: "database"`. Worker isolates share no memory, so in-memory
  limits do not hold.
- `session.freshAge: 60 * 60`. Leave `cookieCache` off where a removed or
  suspended user must lose access on the next request; with it on, access lasts
  until the cache expires. If `getSession` maps `user.publicId` and a cache hit
  drops it, disable the cache.
- `emailAndPassword.disableSignUp: true` **and** `emailOTP({ disableSignUp: true })`.
  The two switches cover different routes. Customer self-serve is a **custom**
  action, not `/sign-up/email`.
- `revokeSessionsOnPasswordReset: true`. Invited staff start `passwordSet: false`;
  flip it in `onPasswordReset`.
- `users.status` is the only sign-in switch. Role decides **where**, not
  **whether**.

## Route gates

Gate `/dashboard` and `/me` in the layout route's `beforeLoad`, through a server
function. That gate is for navigation only. Every server function also checks
the session and permission itself, because it can be called directly.

## `@foundry/auth-ui`

Wrap, do not fork:

- `ChangePasswordForm` — `authClient.changePassword({ revokeOtherSessions: true })`
- `ChangeEmailForm` — current-email OTP then new-email OTP
- `ForgotPasswordForm` — email OTP reset
- `EmailCodeSignIn`, `CodeOtp` — login OTP

Keep wrappers in one shared components folder so dashboard and customer account
share them. Read login search params through the route's `validateSearch`, and
show loading states with the route's `pendingComponent`.

## Roles

From `@foundry/commons`: `admin` / `member` / `user`. Staff → `/dashboard`,
customers → `/me`. The app's landing-path helper must reject off-site
`callbackUrl`s. Members are invitable; only send them to `/no-access` if no
dashboard page admits `member`.

## Dependencies

`@foundry/auth` and `@foundry/auth-ui` must be **direct** deps.
