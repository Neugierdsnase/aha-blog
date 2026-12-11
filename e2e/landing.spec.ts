import { expect, test, type Page } from "@playwright/test";

// The sections fade in on a scroll-driven timeline; reduced motion renders
// them settled so geometry and screenshots don't depend on scroll position.
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

const sections = (page: Page) =>
  page.getByTestId("recent-spread").locator(":scope > section");

test("the two recent sections line up part by part", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  // Each part sits vertically centred in a row shared through subgrid, so
  // counterparts share a centre line even when their heights differ (the
  // poem is taller than the book blurb). Without the subgrid the taller
  // text pushes everything below it down in one column only.
  const centres = await sections(page).evaluateAll((els) =>
    els.map((section) =>
      [...section.children].map((part) => {
        const { top, height } = part.getBoundingClientRect();
        return Math.round(top + height / 2);
      }),
    ),
  );
  expect(centres).toHaveLength(2);
  expect(centres[0]).toHaveLength(5);
  expect(centres[1]).toEqual(centres[0]);
});

test("the recent sections stack on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 900 });
  await page.goto("/");

  const [first, second] = await Promise.all([
    sections(page).first().boundingBox(),
    sections(page).last().boundingBox(),
  ]);
  if (!first || !second) throw new Error("recent sections have no layout box");
  expect(second.y).toBeGreaterThan(first.y + first.height);
});

test("landing page recent sections visual regression", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  // Hide Astro's dev toolbar: a fixed, dev-server-only overlay unrelated to
  // the content under test.
  await page.addStyleTag({
    content: "astro-dev-toolbar { display: none !important; }",
  });
  // The lists show the latest posts and books, which change with every new
  // entry; mask them so the baseline only pins the layout around them.
  await expect(page.getByTestId("recent-spread")).toHaveScreenshot(
    "recent-spread.png",
    { mask: [page.getByTestId("recent-spread").locator("ol")] },
  );
});
