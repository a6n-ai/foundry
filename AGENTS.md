# Foundry — agent guide

Foundry is **packages only** (`@foundry/*`). There are no apps here. Foundry
never imports Relay (email types live in `@foundry/commons`; apps inject
`@relay/email`).

Orientation: [`README.md`](README.md).

## Commands

```sh
pnpm typecheck
pnpm test
pnpm lint
```

## Shared conventions

- Match the repo's language and patterns. Comment only the non-obvious why.
- Read a file before editing it. Search all callers before changing a function.
- Use `rg` and `fd`.
- Before commit: typecheck what changed; test changed logic only. CI runs the full suite.
- Never commit secrets or local AI config (`.cursor/`, MCP config).
- Push only these docs: `README.md`, `ARCHITECTURE.md`, `SECURITY.md`, `AGENTS.md`, `CLAUDE.md`, `packages/design-system/docs/design-language.md`. Write every other doc (specs, plans, design, notes) to `.agents/docs/`, which is gitignored.

## Skills

Committed skills live in `.claude/skills/` (allowlisted in `.gitignore`):

- `foundry-auth` — Better Auth + `@foundry/auth` + `@foundry/auth-ui`

Realm’s `scaffold-client` skill (sibling `realm` repo) copies a lean app and
then follows `foundry-auth`.

## Graph

`commons` / `themes` floor → `ui` → `design-system` → `crm`. Lower layers never
import up. `crm` never imports an app — `<CrmShell>` is slot-based. The admin kit
(`@foundry/ui/admin/*`) never imports `design-system` or `crm`, and imports no router:
apps inject one through `ConsoleRouterProvider`.
`packages/console` is the old copy of the kit, kept only until Realm and Caravan import
`@foundry/ui/admin/*`; change the kit, not it, then delete it.

Packages ship raw `.ts` / `.tsx`, which the consumer's Vite build compiles. Consumers must declare
**direct** dependencies for anything a client component executes, including
nested packages such as `@foundry/realtime`.

## Issues

Local markdown under `.scratch/<feature>/`.
