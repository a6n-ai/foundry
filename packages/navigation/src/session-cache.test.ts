// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createSessionCache } from "./session-cache";

type Session = { user: string };
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
};
const flush = () => vi.advanceTimersByTimeAsync(0);

const load = vi.fn<() => Promise<Session | null>>();
const onChange = vi.fn();
const make = () => createSessionCache<Session>({ load, onChange });

beforeEach(() => {
  vi.useFakeTimers();
  load.mockReset();
  onChange.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("a page change reuses a fresh session without asking the server", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  expect(await cache.get("/b")).toEqual({ user: "ann" });
  expect(load).not.toHaveBeenCalled();
});

test("after 30 s a page change still answers at once and refreshes behind it", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  vi.advanceTimersByTime(31_000);
  const slow = deferred<Session | null>();
  load.mockReturnValue(slow.promise);
  expect(await cache.get("/b")).toEqual({ user: "ann" });
  expect(load).toHaveBeenCalledTimes(1);
  slow.resolve({ user: "ann" });
  await flush();
  expect(onChange).not.toHaveBeenCalled();
});

test("a changed session is announced once and then served", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  vi.advanceTimersByTime(31_000);
  load.mockResolvedValue({ user: "ann-renamed" });
  await cache.get("/b");
  await flush();
  expect(onChange).toHaveBeenCalledTimes(1);
  // onChange reloads the same page; the value just fetched must answer it.
  expect(await cache.get("/b")).toEqual({ user: "ann-renamed" });
  expect(load).toHaveBeenCalledTimes(1);
});

test("a session ended on the server is announced, and the next check reports it", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  vi.advanceTimersByTime(31_000);
  load.mockResolvedValue(null);
  await cache.get("/b");
  await flush();
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(await cache.get("/b")).toBeNull();
});

test("a failed background refresh keeps the current session", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  vi.advanceTimersByTime(31_000);
  load.mockRejectedValue(new Error("offline"));
  expect(await cache.get("/b")).toEqual({ user: "ann" });
  await flush();
  expect(onChange).not.toHaveBeenCalled();
  expect(await cache.get("/c")).toEqual({ user: "ann" });
});

test("after 5 min the server is asked before the page opens", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  vi.advanceTimersByTime(300_001);
  load.mockResolvedValue({ user: "bob" });
  expect(await cache.get("/b")).toEqual({ user: "bob" });
});

test("a same-page refresh asks the server, unless told to keep the session once", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  cache.keepOnce();
  await cache.get("/a");
  expect(load).not.toHaveBeenCalled();
  load.mockResolvedValue({ user: "ann" });
  await cache.get("/a");
  expect(load).toHaveBeenCalledTimes(1);
});

test("a refresh in flight when the session is cleared cannot bring it back", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  vi.advanceTimersByTime(31_000);
  const slow = deferred<Session | null>();
  load.mockReturnValueOnce(slow.promise);
  await cache.get("/b");
  cache.clear();
  slow.resolve({ user: "ann-late" });
  await flush();
  expect(onChange).not.toHaveBeenCalled();
  load.mockResolvedValueOnce({ user: "bob" });
  expect(await cache.get("/c")).toEqual({ user: "bob" });
});

test("a blocking check that was overtaken by clear is not remembered", async () => {
  const cache = make();
  const slow = deferred<Session | null>();
  load.mockReturnValueOnce(slow.promise);
  const first = cache.get("/a");
  cache.clear();
  slow.resolve({ user: "ann" });
  await first;
  load.mockResolvedValueOnce(null);
  expect(await cache.get("/b")).toBeNull();
});

test("nothing is remembered on the server, where the module is shared between people", async () => {
  vi.stubGlobal("window", undefined);
  const cache = make();
  cache.seed("/a", { user: "ann" });
  load.mockResolvedValueOnce({ user: "bob" }).mockResolvedValueOnce({ user: "cat" });
  expect(await cache.get("/a")).toEqual({ user: "bob" });
  expect(await cache.get("/b")).toEqual({ user: "cat" });
});

test("hovering a link and then clicking it does not count as a same-page refresh", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  await cache.get("/b", { preload: true });
  expect(await cache.get("/b")).toEqual({ user: "ann" });
  expect(load).not.toHaveBeenCalled();
});

test("a slow background refresh cannot overwrite a newer same-page refresh", async () => {
  const cache = make();
  cache.seed("/a", { user: "ann" });
  vi.advanceTimersByTime(31_000);
  const slow = deferred<Session | null>();
  load.mockReturnValueOnce(slow.promise).mockResolvedValueOnce({ user: "ann-saved" });
  await cache.get("/b");
  await cache.get("/b");
  slow.resolve({ user: "ann" });
  await flush();
  expect(await cache.get("/c")).toEqual({ user: "ann-saved" });
});

test("an unfinished session is asked for every time, so finishing setup is never answered with the old one", async () => {
  type S = { user: string; ready: boolean };
  const loadSetup = vi.fn<() => Promise<S | null>>();
  const cache = createSessionCache<S>({ load: loadSetup, onChange, complete: (s) => s.ready });
  cache.seed("/setup", { user: "ann", ready: false });
  loadSetup.mockResolvedValueOnce({ user: "ann", ready: false }).mockResolvedValueOnce({ user: "ann", ready: true });
  expect(await cache.get("/a")).toEqual({ user: "ann", ready: false });
  expect(await cache.get("/b")).toEqual({ user: "ann", ready: true });
  await cache.get("/c");
  expect(loadSetup).toHaveBeenCalledTimes(2);
});
