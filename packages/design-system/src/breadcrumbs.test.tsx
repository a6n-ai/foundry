import { expect, it } from "vitest";
import { deriveBreadcrumbs } from "./breadcrumbs";

const labels = (path: string) => deriveBreadcrumbs(path, (s) => s).map((c) => c.label);

it("drops raw public ids but keeps route segments shaped like prefix_word", () => {
  expect(labels("/settings/api_keys/new_order")).toEqual(["settings", "api_keys", "new_order"]);
  expect(labels("/orders/ord_aB3dE5fG7hJ9/edit")).toEqual(["orders", "edit"]);
  expect(labels("/menus/mnw_20260305/dishes/msi_3fa9c01b2d")).toEqual(["menus", "dishes"]);
});
