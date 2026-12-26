import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { defaultUi } from "./ui";

const { Field } = defaultUi;

test.each([undefined, "pw"])("the label points at the input when a show button exists (id %s)", (id) => {
  const html = renderToStaticMarkup(<Field id={id} label="Password" error="Too short" trailing={<button type="button">Show</button>} />);
  const inputId = /<input[^>]* id="([^"]+)"/.exec(html)?.[1];
  expect(inputId).toBeTruthy();
  expect(html).toContain(`for="${inputId}"`);
  expect(html).toContain('aria-invalid="true"');
  expect(html).toContain("aria-describedby=");
});
