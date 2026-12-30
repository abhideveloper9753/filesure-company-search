import { test, expect, type Page } from "@playwright/test";
const input = (page: Page) =>
  page.getByRole("combobox", { name: "Search companies" });
const state = (page: Page) => page.getByLabel("State", { exact: true });
const status = (page: Page) => page.getByLabel("Status", { exact: true });
const sort = (page: Page) => page.getByLabel("Sort companies");
const id = "U63241UP2023PTC100000";

test("name, alias, typo and number evidence", async ({ page }) => {
  await page.goto("/");
  const q = input(page);
  for (const [query, reason, number] of [
    ["Chandika Textiles Pvt Ltd", "Exact company name", id],
    ["Chandka Textiles", "Similar company name", id],
    ["Everlne Foods", "Similar previous company name", "U91543WB1991PTC100411"],
    ["Everline Foods", "Previous company name prefix", "U91543WB1991PTC100411"],
    [id, "Exact registration number", id],
    [id.slice(0, -1) + "9", "Approximate registration number", id],
  ]) {
    await q.fill(query);
    await q.press("Escape");
    const result = page.locator("article").filter({ hasText: number });
    await expect(result).toContainText(reason);
    if (query === "Everline Foods")
      await expect(result.locator("mark")).toHaveText("Everline Foods");
    if (query === id) await expect(result.locator("mark")).toHaveText(id);
  }
  await page.getByText("View details").click();
  await expect(page.getByRole("dialog")).toContainText(id);
  await page.keyboard.press("Escape");
  await q.fill("Unknownxyz");
  await expect(page.getByText("No companies found")).toBeVisible();
});

test("Delhi and Active survive edits, clearing, exclusion and reload", async ({
  page,
}) => {
  await page.goto("/");
  await state(page).selectOption("Delhi");
  await status(page).selectOption("Active");
  const q = input(page);
  await q.fill("Girnar Infra");
  await expect(
    page.getByRole("listbox").getByRole("option").first(),
  ).toContainText("U75355DL2019PLC103562");
  await q.fill("U42279DL2015PLC104384");
  await q.press("Enter");
  await page.reload();
  await expect(q).toHaveValue("U42279DL2015PLC104384");
  await expect(state(page)).toHaveValue("Delhi");
  await expect(status(page)).toHaveValue("Active");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText(
    "Udayan Healthcare Limited",
  );
  await q.fill(id);
  await expect(page.getByText("No matches within these filters")).toBeVisible();
  await page.getByLabel("Clear search", { exact: true }).click();
  await expect(page.locator("h2 span")).toHaveText("42");
  await expect(state(page)).toHaveValue("Delhi");
  await expect(status(page)).toHaveValue("Active");
  await page.getByText("Next", { exact: true }).click();
  await sort(page).selectOption("descending");
  await expect(page.locator("nav span")).toHaveText("Page 1 of 5");
  await page.goBack();
  await expect(page.locator("nav span")).toHaveText("Page 2 of 5");
  await page.goForward();
  await expect(sort(page)).toHaveValue("descending");
  await expect(page.locator("nav span")).toHaveText("Page 1 of 5");
});

test("suggestions keep their relevance order, and recent searches persist", async ({
  page,
}) => {
  await page.goto("/");
  const q = input(page);
  await q.fill("Manthan Logistics Private Limited");
  const choices = page.getByRole("listbox").getByRole("option");
  await expect(choices).toHaveCount(5);
  const initial = await choices.allTextContents();
  await q.press("Escape");
  await sort(page).selectOption("newest");
  await q.click();
  expect(await choices.allTextContents()).toEqual(initial);
  await q.press("Enter");
  await expect(page.locator("article")).toHaveCount(5);
  await page.goto("/");
  await q.click();
  await expect(page.getByRole("listbox")).toContainText(
    "Manthan Logistics Private Limited",
  );
  await page.getByLabel("Clear recent searches").click();
  await q.click();
  await expect(page.getByRole("listbox")).toBeHidden();
});

test("mobile shared URL clamps pages and applies filters before matching", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/?state=Delhi&page=900&status=bogus");
  await expect(page.locator("nav span")).toHaveText("Page 7 of 7");
  await expect(page).toHaveURL(/state=Delhi&page=7$/);
  await page.getByRole("button", { name: "Filters 1" }).click();
  await page.locator("dialog select").last().selectOption("Active");
  await page.getByText("Apply filters").click();
  await input(page).fill("Girnr Infra");
  await input(page).press("Enter");
  await expect(
    page.locator("article").filter({ hasText: "U75355DL2019PLC103562" }),
  ).toContainText("Similar company name");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("short queries share ranked registrations across autocomplete and filtered results", async ({
  page,
}) => {
  await page.goto("/");
  const q = input(page);
  for (const [term, total] of [
    ["C", 20],
    ["ch", 20],
    ["can", 20],
    ["EV", 27],
    ["1", 600],
    ["1000", 2],
    ["U63", 9],
    ["2301", 1],
  ] as const) {
    await q.fill(term);
    await expect(page.locator("h2 span")).toHaveText(String(total));
    const options = page.getByRole("listbox").getByRole("option");
    await expect(options).toHaveCount(Math.min(5, total));
    const top = (await page.locator("article code").allTextContents()).slice(
      0,
      5,
    );
    for (const [i, number] of top.entries())
      await expect(options.nth(i)).toContainText(number);
    await q.press("Enter");
    expect(
      (await page.locator("article code").allTextContents()).slice(0, 5),
    ).toEqual(top);
  }
  await state(page).selectOption("Delhi");
  await status(page).selectOption("Active");
  await q.fill("1");
  await expect(page.locator("nav span")).toHaveText("Page 1 of 5");
  await q.press("Escape");
  await page.getByText("Next", { exact: true }).click();
  await q.fill("CH");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.getByRole("listbox").getByRole("option")).toContainText(
    "Chandika",
  );
  await q.fill("2301");
  await expect(page.locator("article code")).toHaveText(
    "U51297DL1992PTC123016",
  );
  await expect(state(page)).toHaveValue("Delhi");
  await expect(status(page)).toHaveValue("Active");
});
