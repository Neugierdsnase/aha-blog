/**
 * Links each GFM footnote reference to its footnote so CSS can place the note
 * in the margin next to the reference.
 *
 * The markup `remark-gfm` emits stays untouched — inline
 * `<sup><a data-footnote-ref href="#user-content-fn-…">` references plus a
 * trailing `<section data-footnotes>` list — so reader modes, feed readers and
 * screen readers get standard footnotes. The only addition is a CSS anchor
 * pair per footnote: `anchor-name` on its first reference and
 * `position-anchor` on its `<li>`. `src/styles/tufte.css` uses those to
 * position the notes as sidenotes (or, for `mn-` ids, unnumbered margin notes)
 * where anchor positioning is supported; elsewhere they remain endnotes.
 *
 * Kept as a pure `string -> string` function so it can be unit-tested without
 * rendering an Astro component. See `transform.test.ts`.
 */
import { ELEMENT_NODE, parse, renderSync, walkSync } from "ultrahtml";
import type { ElementNode, Node } from "ultrahtml";

const isElement = (node: Node): node is ElementNode =>
  node.type === ELEMENT_NODE;

export function transformTufteContent(html: string): string {
  const ast = parse(html);

  // Pass 1: index the footnote list items by id.
  const items = new Map<string, ElementNode>();
  walkSync(ast, (node) => {
    if (
      !isElement(node) ||
      node.name !== "section" ||
      !("data-footnotes" in node.attributes)
    )
      return;
    const list = node.children.find(
      (c): c is ElementNode => isElement(c) && c.name === "ol",
    );
    for (const li of list?.children ?? []) {
      if (isElement(li) && li.name === "li" && li.attributes.id) {
        items.set(li.attributes.id, li);
      }
    }
  });

  // Pass 2: pair each footnote with its first reference. Anchor names are
  // index-based because footnote ids come from author-chosen labels and are
  // not guaranteed to be valid CSS identifiers.
  const anchored = new Set<string>();
  walkSync(ast, (node) => {
    if (!isElement(node) || !("data-footnote-ref" in node.attributes)) return;
    const id = (node.attributes.href ?? "").slice(1);
    const item = items.get(id);
    if (!item || anchored.has(id)) return;

    const name = `--fn-${anchored.size}`;
    anchored.add(id);
    node.attributes.style = `anchor-name: ${name}`;
    item.attributes.style = `position-anchor: ${name}`;
  });

  return renderSync(ast);
}
