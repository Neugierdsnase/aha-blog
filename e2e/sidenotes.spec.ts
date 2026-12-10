import { expect, test } from "@playwright/test";

// Keep visual tests hermetic: no live webmention.io traffic
test.beforeEach(async ({ page }) => {
  await page.route("https://webmention.io/**", (route) => route.abort());
});

test("footnotes keep their GFM markup and stack in the margin", async ({
  page,
}) => {
  await page.goto("/test-content/sidenotes-test");

  // The markup stays plain GFM footnotes: refs plus a footnotes section.
  const notes = page.locator("section[data-footnotes] li");
  expect(await notes.count()).toBeGreaterThan(5);
  await expect(page.locator("[data-footnote-ref]").first()).toBeVisible();
  await expect(page.locator(".tufte-content > p").first()).toBeVisible();

  const column = await page.locator(".tufte-content > p").first().boundingBox();
  if (!column) throw new Error("text column has no layout box");

  // Each note sits right of the text column, below the previous note. The
  // fixture's "close/closer/closest" references share a line, so this fails
  // unless stack-notes.ts pushes the notes apart.
  await expect
    .poll(() =>
      notes.evaluateAll((els, columnRight) => {
        const boxes = els.map((el) => el.getBoundingClientRect());
        return boxes.flatMap((box, i) => [
          ...(box.left <= columnRight ? [`note ${i} is not in the margin`] : []),
          ...(i > 0 && box.top < boxes[i - 1].bottom
            ? [`note ${i} overlaps note ${i - 1}`]
            : []),
        ]);
      }, column.x + column.width),
    )
    .toEqual([]);
});

test("footnotes fall back to endnotes on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto("/test-content/sidenotes-test");

  const notes = page.locator("section[data-footnotes] li");
  await expect(notes.first()).toHaveCSS("position", "static");
  // Endnotes follow the text instead of floating beside it.
  const [lastParagraph, firstNote] = await Promise.all([
    page.locator(".tufte-content > p").last().boundingBox(),
    notes.first().boundingBox(),
  ]);
  expect(firstNote?.y).toBeGreaterThan(lastParagraph?.y ?? Infinity);
});

test("sidenotes visual regression", async ({ page }) => {
  await page.goto("/test-content/sidenotes-test");
  await page.evaluate(() => document.fonts.ready);

  // Webmentions island settles to empty once the blocked fetch aborts
  await expect(page.locator(".webmentions")).toHaveCount(0);

  const article = page.getByTestId("article-container");
  // Hide Astro's dev toolbar: a fixed, dev-server-only overlay (absent from
  // production) that gets stitched into the tall element screenshot at a
  // nondeterministic position. It is unrelated to the content under test.
  await page.addStyleTag({
    content: "astro-dev-toolbar { display: none !important; }",
  });
  await expect(article).toHaveScreenshot("sidenotes.png");
});
