# CAT Tools course page

A static page at `/library/cat/` that explains what a CAT tool is, walks through the tools a translator here is likely to meet with one lesson each, and ends on a page for choosing between them. Seventeen lessons. Plain HTML, CSS and JavaScript: no build step, no framework, nothing to install.

It sits beside the Library app rather than inside it, so the app itself is untouched.

## Files

```
library/cat/index.html   the page
library/cat/cat.css      its styles
library/cat/cat.js       renderer, search, deep links
library/cat/data.js      the lesson text
library/index.html       your live Library page, with three links added
library-index.diff       the exact difference against the live file
```

## To add it

Unzip at the root of the repo so the files land as `library/cat/...`, then commit. Nothing else changes.

## What changed in library/index.html

Your live page, byte for byte, plus three lines, all links to `/library/cat/`:

1. A visible row between the nav and the app: `CAT TOOLS COURSE  SEVENTEEN LESSONS`, in the site's small uppercase type, aligned with the card below it. This is the one you see without scrolling, at any width. Its few style rules sit in a single `<style>` element on that same line, so nothing else has to be added to the repo.
2. Item `08 CAT Tools course` in the Index menu (the menu that opens on narrow screens).
3. `CAT Tools course` in the footer link list.

The app's own markup is not touched: the new row sits above `#root`, inside `<main>`, and the bundle references (`/library/assets/index-PAOdSajb.js`, `/library/assets/index-9sGcLmDD.css`), `/assets/style.css`, `/assets/library-theme.css` and `/assets/site.js` are unchanged. The two bundle files are not in this zip and were not modified: their SHA-1s match the live files.

## The page

- Header, brand, Arabic name, nav, Index menu and footer are copied from the live Library page, so it reads as the same site.
- Its own search over the seventeen lessons. `trados` puts Lesson 2 first, then Deja Vu, then memoQ. A result opens that lesson and lands on its heading.
- Deep links: `/library/cat/#cat-aegisub` opens that lesson directly.
- A "Back to the Library" link at the top.

## Facts

Every price, platform and free plan was read on the tool's own site on 16 December 2026, and the page says so where it shows them. Where a maker publishes no price (OOONA packages, XTM Cloud), the lesson says that instead of quoting a figure. Prices move; the date is on the page so a reader can judge how old it is.

## Checked before sending

Served locally over a copy of the live site at 1280 and at 390 wide: the Library page with the new row in the first screen and its sections still rendering, the course page, an open lesson, and a search result.

Commit line:

    Add a CAT Tools course page at /library/cat/ with 17 lessons, and link it from the Library page.
