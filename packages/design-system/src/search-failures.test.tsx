// @vitest-environment jsdom
import { toast } from "@foundry/ui/toast";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { FriendsPanel } from "./friends-panel";
import { LocationPicker } from "./location-picker";

vi.mock("@foundry/ui/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
// The dialog's own behaviour is tested elsewhere; here only "did it open" matters.
vi.mock("./responsive-dialog", () => ({
  ResponsiveDialog: ({ open, title }: { open: boolean; title: string }) => (open ? <p>{title}</p> : null),
}));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const fail = async (): Promise<never> => {
  throw new Error("server action failed");
};
const place = (id: string) => ({ id, clientCode: id, name: id, city: null, address: null });

it("shows an error when the friend search throws", async () => {
  render(<FriendsPanel friends={[]} incoming={[]} outgoing={[]} inviteUrl={null} search={fail} act={async () => ({})} />);
  fireEvent.change(screen.getByLabelText("Search friends"), { target: { value: "priya" } });
  await waitFor(() => expect(toast.toasts()[0]?.title).toBe("Search failed. Please try again."), { timeout: 2000 });
});

it("opens the picker when detecting a suggestion throws", async () => {
  render(<LocationPicker fetchLocations={async () => [place("a"), place("b")]} detectSuggestion={fail} promptEveryVisit />);
  await waitFor(() => expect(screen.getByText("Choose your location")).toBeTruthy());
});

it("reports a failed location load instead of leaving it unhandled", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const { container } = render(<LocationPicker fetchLocations={fail} detectSuggestion={fail} />);
  await waitFor(() => expect(error).toHaveBeenCalled());
  expect(container.textContent).toBe("");
});
