import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import Loading from "../src/app/loading";
import ErrorPage from "../src/app/error";

it("announces loading without a synthetic delay", () => {
  const html = renderToStaticMarkup(createElement(Loading));
  expect(html).toContain('role="status"');
  expect(html).toContain("Loading companies");
});

it("renders an accessible failure notice and retry control", () => {
  const html = renderToStaticMarkup(createElement(ErrorPage, { reset: vi.fn() }));
  expect(html).toContain('role="alert"');
  expect(html).toContain("Retry");
});
