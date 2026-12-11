// @vitest-environment node
import { createRequire } from "node:module"
import { expect, it } from "vitest"

const require = createRequire(import.meta.url)

// The `./*` export only reaches `.tsx` files, so every `.ts` and folder entry needs its own line.
it.each([
  "filters",
  "theme",
  "nav",
  "run-action",
  "error-text",
  "use-url-filter",
  "search-param",
  "org/types",
  "org/members",
  "org/roles",
  "app-shell",
  "testing",
])("resolves @foundry/ui/admin/%s", (name) => {
  expect(require.resolve(`@foundry/ui/admin/${name}`)).toContain(`/src/admin/${name}`)
})
