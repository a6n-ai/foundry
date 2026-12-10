# @foundry/clover

Clover Platform + Ecommerce integration for Realm client apps. Apps own
orders/payments/ledger schemas and domain services; this package is the shared
Clover surface (API client, OAuth, plugin UI).

## Layout

| Export | Contents |
|---|---|
| `@foundry/clover` | OAuth, API client, store adapters |
| `@foundry/clover/plugin` | Client-safe plugin catalog metadata |
| `@foundry/clover/ui` | Settings connect/disconnect panel |

Dependency rule: never imports an app. Persist via injected `IntegrationsConfigStore`.

## Add Clover to an app (checklist)

1. **Env** — `CLOVER_APP_ID`, `CLOVER_APP_SECRET` (Developer App Settings), optional webhook auth; set `BETTER_AUTH_URL` for OAuth redirect. Not needed for API-token mode (below).
2. **Deps** — `"@foundry/clover": "workspace:*"` and add `@foundry/clover` to `transpilePackages` (for `./ui`).
3. **Store** — implement `IntegrationsConfigStore` (usually `integrations_config` JSON) and pass it to `getCloverConnection` / `installCloverPlugin` / `createCloverClient`.
4. **Routes**
   - Settings → Clover (after install): render `CloverSettingsPanel` with connect/disconnect actions.
   - `GET /api/integrations/clover/callback` — `parseCloverOAuthCallback` → `consumeCloverOAuthState` → `exchangeCloverAuthorizationCode` → `persistCloverOAuthConnection`.
5. **OAuth helpers** — use package `createCloverOAuthState`, `cloverOAuthRedirectUri`, `buildCloverAuthorizeUrl` (no app-local copies).

## Two ways to connect a merchant

`CloverConnection.authMode` picks the credential:

| | `oauth` (default) | `apiToken` |
|---|---|---|
| Credential | developer app + refreshable token pair | permanent merchant tokens (Clover dashboard → Setup → API Tokens) |
| Needs `CLOVER_APP_ID`/`SECRET` | yes | no |
| Platform (v3) auth | access token | `apiToken` |
| Ecommerce (v1) auth | *same* access token | `ecommercePrivateToken` — **a different credential** |
| Connect with | `startCloverConnectAction` → callback → `persistCloverOAuthConnection` | `verifyCloverApiToken` → `connectCloverWithApiToken` |
| Webhooks | yes | **no** — Clover only delivers to a registered app; sync manually |

Platform and Ecommerce are separate Clover API surfaces with separate tokens. A
single OAuth access token happens to work for both, which is what hides this —
under API-token auth they are not interchangeable. `CloverApiClient.bearerFor()`
routes by request origin, so callers never pick a token themselves.

The Ecommerce fields are optional: an integration that only syncs catalog and
employees never needs them. Checkout without them throws rather than 401s.

Everything downstream (`createCloverClient`, every client method) stays
mode-agnostic — auth resolves once, in `bearerFor` / `getAccessToken`.

Always call `verifyCloverApiToken` before persisting an admin-submitted token — a
wrong merchant id or environment otherwise lands a dead connection in config.

Generic Integrations catalog chrome (non-Clover plugin tiles) lives in `@foundry/crm` (`IntegrationPluginCard`).
