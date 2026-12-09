import { isWorkers } from "@foundry/commons/runtime/platform";

export type WaitUntil = (task: Promise<unknown>) => void;

let keepAlive: WaitUntil | null = null;

/**
 * The app gives its runtime's waitUntil once at startup (`waitUntil` from `cloudflare:workers`), so this
 * package imports no framework or adapter. `null` clears it.
 */
export function configureBackground(waitUntil: WaitUntil | null): void {
  keepAlive = waitUntil;
}

let warned = false;

/**
 * Work the response must not wait for. On Workers an un-awaited promise is
 * cancelled when the response ends, so it goes to waitUntil; on Node it runs
 * detached. Failures are logged, never thrown.
 */
export function runInBackground(task: () => Promise<unknown>, label: string): void {
  const run = Promise.resolve()
    .then(task)
    .catch((err) => console.error(label, err));
  if (keepAlive) keepAlive(run);
  else if (isWorkers() && !warned) {
    warned = true;
    console.error("runInBackground: call configureBackground(waitUntil) at startup, or work after the response is cancelled");
  }
}
