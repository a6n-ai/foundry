import { expect, test } from "vitest";
import { errorText } from "./error-text";

test("never shows the raw error", () => {
  expect(errorText(new Error('duplicate key value violates "wallet_pkey"'))).toBe("Couldn't save. Try again.");
});
