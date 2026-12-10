import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// The root barrel brings the cache, pino and libphonenumber with it, so browser files name the subpath.
it("no .tsx file takes a value from the @foundry/commons root", () => {
  const packages = join(__dirname, "../../..");
  const offenders = readdirSync(packages).flatMap((name) => {
    const src = join(packages, name, "src");
    if (!existsSync(src)) return [];
    return (readdirSync(src, { recursive: true }) as string[])
      .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
      .filter((f) => /^(import|export) (?!type )[^;"']*?from ["']@foundry\/commons["']/m.test(readFileSync(join(src, f), "utf8")))
      .map((f) => `${name}/src/${f}`);
  });
  expect(offenders).toEqual([]);
});
