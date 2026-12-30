import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import Papa from "papaparse";
import type { RawCompany } from "../../src/types/company";

const rows = Papa.parse<RawCompany>(
  readFileSync("public/data/companies.csv", "utf8"),
  { header: true, skipEmptyLines: true },
).data;
const longest = rows.reduce((a, b) => (a.name.length > b.name.length ? a : b));

test("renders all seven fields on every card across the 60 pages", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  const months = "Jan Feb Mar Apr May Jun Jul Aug Sept Oct Nov Dec".split(" ");
  for (let i = 0; i < 60; i++) {
    await expect(page.locator("nav span")).toHaveText(
      "Page " + (i + 1) + " of 60",
    );
    const actual = await page
      .locator("article")
      .evaluateAll((cards) =>
        cards.map((card) =>
          [
            "h3",
            "code",
            ".badge",
            ".former",
            "dl div:first-child dd",
            "dl div:nth-child(2) dd",
            "dl div:last-child dd",
          ].map((sel) => card.querySelector(sel)?.textContent ?? ""),
        ),
      );
    const expected = rows.slice(i * 10, i * 10 + 10).map((c) => {
      const [y, m, d] = c.incorporated.split("-");
      const amount = c.paid_up_capital_inr;
      const grouped =
        amount.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") +
        "," +
        amount.slice(-3);
      return [
        c.name,
        c.company_number,
        c.status,
        c.old_name ? "Formerly " + c.old_name : "",
        c.state,
        Number(d) + " " + months[Number(m) - 1] + " " + y,
        "₹" + grouped,
      ];
    });
    expect(actual).toEqual(expected);
    if (i < 59) await page.getByText("Next", { exact: true }).click();
  }
});

test("keyboard focus, invalid URL, hostile input and unavailable storage", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) errors.push(m.text());
  });
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    }),
  );
  await page.goto("/?state=bad&status=no&sort=oops&page=-5");
  await expect(page).toHaveURL(/3110\/$/);
  const q = page.getByRole("combobox", { name: "Search companies" });
  await q.fill("Ch");
  await q.press("ArrowDown");
  await expect(q).toHaveAttribute("aria-activedescendant", "item0");
  await q.press("Escape");
  await q.press("Enter");
  const heading = page.locator("h2");
  await expect(heading).toBeFocused();
  await expect(heading).toHaveCSS("outline-style", "solid");
  await expect(heading).toHaveAttribute("aria-live", "polite");
  for (const text of [
    "<img src=x onerror=alert(1)>",
    "🚀",
    "!!!!!",
    "x".repeat(10000),
    "不存在",
    "U00000000000000000000",
  ]) {
    await q.fill(text);
    await expect(page.locator("article")).toHaveCount(0);
    await expect(page.locator("main img")).toHaveCount(0);
  }
  await q.fill(" ".repeat(500));
  await expect(heading).toContainText("600");
  await q.fill("１０００");
  await expect(page.locator("article")).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("suggestions, longest name, controls and empty states fit six widths", async ({
  page,
}) => {
  await page.goto("/");
  const q = page.locator("input");
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 740 });
    await q.fill("Ch");
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    expect(
      await list.evaluate((e) => {
        const box = e.getBoundingClientRect();
        return (
          box.left >= 0 &&
          box.right <= innerWidth &&
          box.top >=
            document.querySelector("input")!.getBoundingClientRect().bottom
        );
      }),
    ).toBe(true);
    await q.fill(longest.company_number);
    await q.press("Escape");
    await expect(page.locator("article h3")).toHaveText(longest.name);
    expect(
      await page.evaluate(
        () =>
          [...document.querySelectorAll("button,input,select")].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.width < 24 || r.height < 24);
          }).length,
      ),
    ).toBe(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await q.fill("xyzunknown");
    await expect(page.locator(".empty")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
