import { afterEach, describe, expect, it, vi } from "vitest";
import { configureBackground, runInBackground } from "./background";

describe("runInBackground", () => {
  afterEach(() => {
    configureBackground(null);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("never throws and logs a rejection with its label", async () => {
    const err = new Error("boom");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => runInBackground(() => Promise.reject(err), "bell")).not.toThrow();
    await vi.waitFor(() => expect(log).toHaveBeenCalledWith("bell", err));
  });

  it("runs the task exactly once", async () => {
    const task = vi.fn(() => Promise.resolve());
    runInBackground(task, "once");
    await vi.waitFor(() => expect(task).toHaveBeenCalledTimes(1));
  });

  it("hands the running task to the configured waitUntil", async () => {
    const waitUntil = vi.fn();
    configureBackground(waitUntil);
    const task = vi.fn(() => Promise.resolve());
    runInBackground(task, "kept alive");
    expect(waitUntil).toHaveBeenCalledTimes(1);
    expect(waitUntil.mock.calls[0]![0]).toBeInstanceOf(Promise);
    await vi.waitFor(() => expect(task).toHaveBeenCalledTimes(1));
  });

  it("keeps a failing task from rejecting the promise it hands to waitUntil", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const waitUntil = vi.fn();
    configureBackground(waitUntil);
    runInBackground(() => Promise.reject(new Error("boom")), "bell");
    await expect(waitUntil.mock.calls[0]![0]).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith("bell", expect.any(Error));
  });

  it("on Workers without a configured waitUntil, says so and still runs the task", async () => {
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const task = vi.fn(() => Promise.resolve());
    runInBackground(task, "lost");
    await vi.waitFor(() => expect(task).toHaveBeenCalledTimes(1));
    expect(log).toHaveBeenCalledWith(expect.stringContaining("configureBackground"));
  });

  it("off Workers without a configured waitUntil stays quiet", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const task = vi.fn(() => Promise.resolve());
    runInBackground(task, "plain");
    await vi.waitFor(() => expect(task).toHaveBeenCalledTimes(1));
    expect(log).not.toHaveBeenCalled();
  });
});
