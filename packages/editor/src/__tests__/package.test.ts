import { expect, it } from "vitest"
import pkg from "../../package.json" with { type: "json" }

// Apps install this package straight from git, where pnpm refuses `catalog:` versions.
it("names a real version for every runtime dependency", () => {
  expect(Object.entries(pkg.dependencies).filter(([, version]) => version.startsWith("catalog:"))).toEqual([])
})
