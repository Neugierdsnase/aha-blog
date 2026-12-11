type WebmentionAuthor = {
  name: string;
  photo?: string;
  url?: string;
};

type Webmention = {
  type: string;
  author: WebmentionAuthor;
  url: string;
  published?: string;
  content?: { text?: string };
};

const API_URL = "https://webmention.io/api/mentions.jf2";

/** Third-party data only becomes an `href`/`src` when it is an http(s) URL. */
const safeUrl = (value?: string) =>
  value && /^https?:\/\//i.test(value) ? value : undefined;

const profileUrl = (mention: Webmention) =>
  safeUrl(mention.author.url) ?? safeUrl(mention.url);

/** Strings are appended as text nodes, never parsed as HTML. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | undefined> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined) node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function avatar(author: WebmentionAuthor) {
  const photo = safeUrl(author.photo);
  return photo
    ? el("img", { src: photo, alt: author.name })
    : el("span", {}, author.name.charAt(0));
}

function faces(label: string, mentions: Webmention[]) {
  const count = mentions.length;
  return el(
    "div",
    { class: "webmention-section" },
    el("h4", {}, `${count} ${label}${count !== 1 ? "s" : ""}`),
    el(
      "div",
      { class: "webmention-faces" },
      ...mentions.map((mention) =>
        el(
          "a",
          {
            href: profileUrl(mention),
            title: mention.author.name,
            class: "webmention-face",
          },
          avatar(mention.author),
        ),
      ),
    ),
  );
}

function reply(mention: Webmention) {
  const { author, published, content } = mention;
  const byline = el("div", {}, el("a", { href: profileUrl(mention) }, author.name));
  if (published) {
    const date = new Date(published).toLocaleDateString("de-DE");
    byline.append(el("time", { datetime: published }, date));
  }

  const photo = safeUrl(author.photo);
  const header = el("div", { class: "webmention-reply-author" }, byline);
  if (photo) header.prepend(el("img", { src: photo, alt: author.name }));

  const node = el("div", { class: "webmention-reply" }, header);
  if (content?.text) {
    node.append(el("div", { class: "webmention-reply-content" }, content.text));
  }
  return node;
}

function replies(mentions: Webmention[]) {
  const count = mentions.length;
  return el(
    "div",
    { class: "webmention-section" },
    el("h4", {}, `${count} Repl${count !== 1 ? "ies" : "y"}`),
    el("div", { class: "webmention-replies" }, ...mentions.map(reply)),
  );
}

function render(mentions: Webmention[]) {
  const ofType = (...types: string[]) =>
    mentions.filter((mention) => types.includes(mention.type));
  const sections = [
    ["Like", ofType("like")],
    ["Repost", ofType("repost")],
  ] as const;

  const root = el("div", { class: "webmentions" }, el("h3", {}, "Webmentions"));
  for (const [label, group] of sections) {
    if (group.length > 0) root.append(faces(label, group));
  }
  const replyGroup = ofType("reply", "mention");
  if (replyGroup.length > 0) root.append(replies(replyGroup));
  return root;
}

/**
 * Fetches the webmentions for `placeholder.dataset.webmentions` and replaces
 * the placeholder with them. Leaves the page untouched when there are none or
 * the request fails.
 */
export async function loadWebmentions(placeholder: HTMLElement) {
  const target = placeholder.dataset.webmentions;
  if (!target) return;

  try {
    const response = await fetch(
      `${API_URL}?target=${encodeURIComponent(target)}`,
    );
    const data = (await response.json()) as { children?: Webmention[] };
    const mentions = data.children ?? [];
    if (mentions.length > 0) placeholder.replaceWith(render(mentions));
  } catch (error) {
    console.error("Failed to fetch webmentions:", error);
  }
}
