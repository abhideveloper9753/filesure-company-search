import { test, expect } from "@playwright/test";

test("directory actions and accessible search", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const q = page.getByRole("combobox", { name: "Search companies" });
  await expect(page.locator("article")).toHaveCount(10);
  await expect(page.locator("article").first()).toContainText(
    "Chandika Textiles",
  );
  await expect(
    page.getByLabel("State", { exact: true }).locator("option"),
  ).toHaveCount(11);
  await expect(
    page.getByLabel("Status", { exact: true }).locator("option"),
  ).toHaveCount(5);
  await page.getByText("Next", { exact: true }).click();
  await expect(page.getByText("Page 2 of 60")).toBeVisible();
  await q.fill("Manthan Logistics Private Limited");
  await q.press("Escape");
  await expect(page.locator("article")).toHaveCount(5);
  await page
    .getByLabel("State", { exact: true })
    .selectOption({ label: "Telangana" });
  await page
    .getByLabel("Status", { exact: true })
    .selectOption({ label: "Active" });
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByLabel("Sort companies").selectOption("newest");
  await expect(page.locator("article").first()).toContainText(
    "U98736TG2000PTC157129",
  );
  await page.reload();
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByText("Reset filters").click();
  await q.fill("Everline Foods");
  await q.press("ArrowDown");
  await expect(page.locator('[aria-selected="true"]')).toContainText("Quillon");
  await q.press("Enter");
  await expect(q).toHaveValue("U91543WB1991PTC100411");
  const details = page.getByText("View details");
  await details.click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("Everline Foods Pvt Ltd");
  await sheet.getByLabel("Copy registration number").click();
  await expect(sheet).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "U91543WB1991PTC100411",
  );
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(details).toBeFocused();
  await q.fill("notfoundxyz");
  await expect(page.getByText("No companies found")).toBeVisible();
  await q.fill("!".repeat(500));
  await expect(q).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Clear search", { exact: true }).click();
  await expect(page.locator("article")).toHaveCount(10);
});

test("responsive cards, filters and dialogs", async ({ page }) => {
  await page.goto("/");
  for (const width of [1440, 1024, 768, 390, 375, 320]) {
    await page.setViewportSize({ width, height: width > 600 ? 950 : 844 });
    await page.evaluate(() => document.fonts.ready);
    const fits = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(await fits(), String(width)).toBe(true);
    if (process.env.CAPTURE)
      await page.screenshot({ path: "../directory-" + width + ".png" });
    const view = page.getByText("View details").first();
    await view.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(
      await page
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      String(width),
    ).toBe(true);
    await page.getByLabel("Close", { exact: true }).click();
    await page.evaluate(() => scrollTo(0, 0));
  }
  await page.getByText("Filters", { exact: true }).click();
  await page.locator("dialog select").first().selectOption({ label: "Delhi" });
  await page.getByText("Apply filters").click();
  await expect(page.locator("h2")).toContainText("70");
  await page.getByLabel("Remove Delhi").click();
  await expect(page.locator("h2")).toContainText("600");
});

for (const [label, option, pages] of [
  ["State", "Delhi", 7],
  ["Status", "Active", 34],
] as const) {
  test(label + " changes reset pagination and the shared URL", async ({ page }) => {
    await page.goto("/");
    const next = page.getByRole("button", { name: "Next" });
    await next.click();
    await expect(page.locator("nav span")).toHaveText("Page 2 of 60");
    await page.getByLabel(label, { exact: true }).selectOption({ label: option });
    await expect(page.locator("nav span")).toHaveText("Page 1 of " + pages);
    expect(new URL(page.url()).searchParams.has("page")).toBe(false);
    await next.click();
    await page.reload();
    await expect(page.locator("nav span")).toHaveText("Page 2 of " + pages);
    await page.getByRole("button", { name: "Previous" }).click();
    await expect(page.locator("nav span")).toHaveText("Page 1 of " + pages);
  });
}

for (const submit of ["Search button", "Enter"]) {
  test("hover alone preserves the typed query on " + submit, async ({ page }) => {
    await page.goto("/");
    const input = page.getByRole("combobox", { name: "Search companies" });
    await input.fill("Manthan");
    await page.getByRole("option").first().hover();
    if (submit === "Enter") await input.press("Enter");
    else await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(input).toHaveValue("Manthan");
    expect(new URL(page.url()).searchParams.get("q")).toBe("Manthan");
    await expect(page.getByRole("listbox")).toBeHidden();
  });
}

test("clicking a suggestion explicitly selects its registration", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Search companies" });
  await input.fill("Everline Foods");
  await page.getByRole("option", { name: /Quillon/ }).click();
  await expect(input).toHaveValue("U91543WB1991PTC100411");
});
