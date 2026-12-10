import { describe, expect, it } from "vite-plus/test";
import { transformTufteContent } from "./transform";

/**
 * Builds the HTML that `remark-gfm` emits for footnotes: inline `<sup>`
 * references plus the trailing `<section data-footnotes>` that holds each body
 * and a back-reference link.
 */
function withFootnotes(...ids: string[]): string {
  const refs = ids
    .map(
      (id, i) =>
        `<sup><a href="#user-content-fn-${id}" id="user-content-fnref-${id}" data-footnote-ref aria-describedby="footnote-label">${i + 1}</a></sup>`,
    )
    .join(" ");
  const items = ids
    .map(
      (id) =>
        `<li id="user-content-fn-${id}"><p>Body of ${id}. ` +
        `<a href="#user-content-fnref-${id}" data-footnote-backref class="data-footnote-backref">↩</a></p></li>`,
    )
    .join("");
  return (
    `<p>Text ${refs}.</p>` +
    `<section data-footnotes class="footnotes">` +
    `<h2 class="sr-only" id="footnote-label">Footnotes</h2>` +
    `<ol>${items}</ol></section>`
  );
}

describe("transformTufteContent", () => {
  it("keeps the semantic markup and the footnotes section intact", () => {
    const input =
      "<h2>Heading</h2><p>Para</p><ul><li>a</li></ul><ol><li>b</li></ol><blockquote><p>Q</p></blockquote>";
    expect(transformTufteContent(input)).toBe(input);

    const out = transformTufteContent(withFootnotes("1"));
    expect(out).toContain("<section data-footnotes");
    expect(out).toContain("Body of 1.");
    expect(out).toContain("data-footnote-backref");
    expect(out).not.toContain("tufte-");
  });

  it("pairs each reference with its footnote through a unique anchor", () => {
    const out = transformTufteContent(withFootnotes("a", "mn-b", "c"));
    for (const [id, name] of [
      ["a", "--fn-0"],
      ["mn-b", "--fn-1"],
      ["c", "--fn-2"],
    ]) {
      expect(out).toMatch(
        new RegExp(`href="#user-content-fn-${id}"[^>]*style="anchor-name: ${name}"`),
      );
      expect(out).toContain(
        `<li id="user-content-fn-${id}" style="position-anchor: ${name}">`,
      );
    }
  });

  it("anchors a footnote referenced twice to its first reference only", () => {
    const input =
      `<p>One<sup><a href="#user-content-fn-x" data-footnote-ref>1</a></sup> ` +
      `again<sup><a href="#user-content-fn-x" data-footnote-ref>1</a></sup>.</p>` +
      `<section data-footnotes><ol><li id="user-content-fn-x"><p>X.</p></li></ol></section>`;
    const out = transformTufteContent(input);
    expect(out.match(/anchor-name/g)).toHaveLength(1);
    expect(out.indexOf("anchor-name")).toBeLessThan(out.indexOf("again"));
  });

  it("uses safe anchor names for labels that are not CSS identifiers", () => {
    const out = transformTufteContent(withFootnotes("1.2 ä"));
    expect(out).toContain("anchor-name: --fn-0");
    expect(out).toContain("position-anchor: --fn-0");
  });

  it("leaves a reference without a matching footnote untouched", () => {
    const input =
      '<p>Dangling<sup><a href="#user-content-fn-missing" data-footnote-ref>1</a></sup>.</p>';
    expect(transformTufteContent(input)).not.toContain("style=");
  });

  it("ignores links that are not footnote references", () => {
    const input =
      `<p><a href="#user-content-fn-1">plain</a></p>` +
      `<section data-footnotes><ol><li id="user-content-fn-1"><p>X.</p></li></ol></section>`;
    expect(transformTufteContent(input)).not.toContain("anchor-name");
  });
});
