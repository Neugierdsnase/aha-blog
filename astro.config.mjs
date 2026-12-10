import mdx from "@astrojs/mdx";
import { satteri } from "@astrojs/markdown-satteri";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

import react from "@astrojs/react";

/**
 * Opens external links in a new tab. Markdown links can't carry attributes;
 * inline JSX `<a>` tags in MDX are separate nodes and keep the attributes they
 * were written with. A hast plugin for Sätteri, Astro's Markdown processor
 * (rehype plugins would require switching to the unified processor).
 */
const externalLinks = {
  name: "external-links",
  element: {
    filter: ["a"],
    visit(node, ctx) {
      if (!/^(https?:)?\/\//.test(String(node.properties.href ?? ""))) return;
      ctx.setProperty(node, "target", "_blank");
      ctx.setProperty(node, "rel", ["noopener"]);
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: "https://blog.vomkonstant.in",
  markdown: {
    syntaxHighlight: false,
    // MDX inherits this processor.
    processor: satteri({
      features: { gfm: { footnotes: true } },
      hastPlugins: [externalLinks],
    }),
  },
  integrations: [mdx(), sitemap(), react()],
  vite: {
    resolve: {
      dedupe: ["react", "react-dom"],
    },
    plugins: [tailwindcss()],
  },
});
