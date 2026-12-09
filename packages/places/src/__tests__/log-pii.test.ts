import { afterEach, expect, it, vi } from "vitest";
import { awsPlaceProvider } from "../aws-provider";

const logged = vi.hoisted(() => [] as unknown[]);
vi.mock("@foundry/commons/logger", () => ({
  createLogger: () => ({ error: (...args: unknown[]) => logged.push(args), warn: (...args: unknown[]) => logged.push(args), info: () => {} }),
}));

const address = "42 Private Lane";
const echo = vi.fn(async () => {
  throw new Error(`upstream rejected "${address}"`);
});

afterEach(() => {
  vi.unstubAllGlobals();
  logged.length = 0;
});

it.each([
  ["aws suggest", () => awsPlaceProvider({ region: "ca-central-1", credentials: { accessKeyId: "a", secretAccessKey: "b" }, fetch: echo }).suggest(address)],
  ["aws resolve", () => awsPlaceProvider({ region: "ca-central-1", credentials: { accessKeyId: "a", secretAccessKey: "b" }, fetch: echo }).resolve({ address, persist: false })],
])("%s logs the failure without the customer's address", async (_name, call) => {
  vi.stubGlobal("fetch", echo);
  await call();
  expect(logged.length).toBeGreaterThan(0);
  expect(JSON.stringify(logged)).not.toContain(address);
});
