import type { Channel, RealtimeEvent } from "../index";

// Fan-out abstraction. MemoryBus reaches the streams in this process only; the remote bus
// (remote-bus.ts) is for when instances must reach each other.
export interface Bus {
  publish(channel: Channel, event: RealtimeEvent): void | Promise<void>;
  subscribe(channel: Channel, cb: (e: RealtimeEvent) => void): () => void;
}
