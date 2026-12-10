// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useColumnLayout } from "./column-layout";

vi.mock("@foundry/ui/navigation", () => ({ usePathname: () => "/orders" }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const columns = [{ key: "name" }];
const kindWidth = {};

function Table() {
  const layout = useColumnLayout(columns, kindWidth, false, false);
  return <div data-width={layout.widthOf("name")}>{layout.resizer("name", "Name")}</div>;
}

it("saves a resized width once per drag, even under StrictMode", () => {
  HTMLElement.prototype.setPointerCapture = () => {};
  HTMLElement.prototype.releasePointerCapture = () => {};
  const setItem = vi.spyOn(Storage.prototype, "setItem");
  render(<StrictMode><Table /></StrictMode>);
  const handle = screen.getByRole("separator");
  // jsdom's PointerEvent drops button/clientX from the init, so send mouse events under the pointer names.
  const send = (type: string, clientX: number) => fireEvent(handle, new MouseEvent(type, { bubbles: true, button: 0, clientX }));
  send("pointerdown", 0);
  // Release before React has rendered the last move: the pending update makes React run any updater during render.
  act(() => {
    send("pointermove", 40);
    send("pointerup", 40);
  });
  expect(setItem).toHaveBeenCalledTimes(1);
  expect(Object.keys(JSON.parse(setItem.mock.calls[0]![1]))).toEqual(["name"]);
  expect(JSON.parse(setItem.mock.calls[0]![1]).name).toBe(Number(handle.parentElement!.dataset.width));
});
