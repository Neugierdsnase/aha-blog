# CLAUDE.md

This file provides guidance to Claude Code when working on this repository.

## Project Overview

Personal blog built with Astro 7, using Tufte CSS for typography. Content
includes blog posts and book reviews written in MDX.

## Commands

- `npm run dev` - Start development server
- `npm run build` - Type-check and build for production
- `npm run lint` - Run oxlint
- `npx playwright test` - Run e2e visual regression tests

## Code Review Standards

After completing any implementation, review the code for:

- Functions longer than 30 lines (likely doing too much)
- Logic duplicated more than twice (extract to utility)
- Any `any` type usage in TypeScript (replace with real types)
- Components with more than 3 props that could be grouped into an object
- Missing error handling on async operations

Run /simplify before presenting code to the user.

## Architecture

### Content Structure

- `src/content/blog/` - Blog posts (MDX)
- `src/content/book/` - Book reviews (MDX)
- `src/content/test-content/` - Test fixtures for visual regression
- `cv/` - CV as [JSON Resume](https://jsonresume.org/schema) data, one file per
  language (`resume.en.json`, `resume.de.json`); not rendered by the site

### Key Components

- `TufteContent.astro` - Wraps rendered markdown in `.tufte-content`, pairs GFM
  footnotes with their references for margin placement
- `Article.astro` - Article layout, a native `<article class="tufte-article">`
- `Epigraph.astro`, `PostHeading.astro`, `BookHeading.astro` - Tufte title and
  epigraph markup

### Styling

- Tailwind CSS 4 for utility styles
- `src/styles/tufte.css` - Tufte typography as plain CSS in
  `@layer components`, applied to the unmodified semantic HTML (no custom
  elements or shadow DOM, so reader modes and screen readers see normal
  markup)

### Footnotes/Sidenotes

GFM footnotes stay standard footnotes in the HTML (`<sup>` refs plus the
`<section data-footnotes>` list). Use `[^note]` syntax for sidenotes or an `mn-`
prefixed id (`[^mn-note]`) for margin notes (no number). On wide screens in
browsers with CSS anchor positioning, `tufte.css` places each note in the
margin next to its reference; elsewhere they render as endnotes.

- `src/lib/tufte-content/transform.ts` adds the `anchor-name` /
  `position-anchor` pair linking each reference to its note.
- `src/lib/tufte-content/stack-notes.ts` pushes overlapping margin notes apart
  at runtime.

Both are unit-tested via `npm test`.
