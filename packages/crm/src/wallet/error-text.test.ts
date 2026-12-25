import { expect, test } from "vitest";
import { errorText } from "./error-text";

test("shows a validation error's own copy", () => {
  expect(errorText(Object.assign(new Error("Value per coin must be more than 0."), { name: "ValidationError" }))).toBe(
    "Value per coin must be more than 0.",
  );
  expect(errorText(Object.assign(new Error("Coin rates are set in CAD."), { status: 400 }))).toBe("Coin rates are set in CAD.");
});

test("never shows a raw or server error", () => {
  expect(errorText(new Error('duplicate key value violates "wallet_pkey"'))).toBe("Couldn't save. Try again.");
  expect(errorText(Object.assign(new Error("boom"), { status: 500 }))).toBe("Couldn't save. Try again.");
  expect(errorText("nope")).toBe("Couldn't save. Try again.");
});

test("shows session and permission copy, not an empty message", () => {
  expect(errorText(Object.assign(new Error("Session expired. Please log in again."), { status: 401 }))).toBe(
    "Session expired. Please log in again.",
  );
  expect(errorText(Object.assign(new Error(""), { status: 400 }))).toBe("Couldn't save. Try again.");
});
