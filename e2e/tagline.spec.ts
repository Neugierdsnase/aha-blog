import { expect, test, type Page } from "@playwright/test";

/** Scroll so the content's top edge sits `offset` px below the tagline's centre. */
async function scrollContentTo(page: Page, offset: number) {
  await page.evaluate((offset) => {
    const tagline = document.querySelector("[data-tagline]")!.getBoundingClientRect();
    const contentTop = document.getElementById("hero")!.getBoundingClientRect().bottom;
    const centre = (tagline.top + tagline.bottom) / 2;
    window.scrollBy(0, contentTop - centre - offset);
  }, offset);
}

const words = (page: Page) => page.locator("[data-tagline] .tagline-words");
const burst = (page: Page) => page.locator("[data-tagline] .burst");
const isOpen = (page: Page) => burst(page).evaluate((el) => el.matches(":popover-open"));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
});

test("the tagline holds until the content reaches it", async ({ page }) => {
  await scrollContentTo(page, 10);
  // Give a misfiring scroll handler the chance to burst
  await page.waitForTimeout(300);
  expect(await isOpen(page)).toBe(false);
  await expect(words(page)).toHaveCSS("opacity", "1");
});

test("the tagline bursts upwards on contact and never comes back", async ({ page }) => {
  await scrollContentTo(page, -2);

  await expect.poll(() => isOpen(page)).toBe(true);
  // Every star rises above the line it burst from
  await expect
    .poll(() =>
      page.evaluate(() => {
        const line = document.querySelector("[data-tagline]")!.getBoundingClientRect();
        const centre = (line.top + line.bottom) / 2;
        return [...document.querySelectorAll("[data-tagline] .burst-star")].filter(
          (star) => star.getBoundingClientRect().bottom >= centre,
        ).length;
      }),
    )
    .toBe(0);
  await expect(words(page)).toHaveCSS("opacity", "0");
  await expect.poll(() => isOpen(page)).toBe(false);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await expect(words(page)).toHaveCSS("opacity", "0");
  expect(await isOpen(page)).toBe(false);
});
