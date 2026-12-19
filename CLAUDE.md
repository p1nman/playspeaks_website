# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Static marketing site for Celeste Inman, LLC (play therapy / counseling practice), served at www.playspeaks.com (see `CNAME`, so likely GitHub Pages). Plain HTML + one shared `style.css` + small vanilla JS files. No build step, package manager, framework, linter, or test suite.

GitHub Pages builds the site from `main` with Jekyll, and every file in the repo is published unless `_config.yml` excludes it (dotfiles and dot-folders are skipped automatically). Add new repo-only files such as notes or tooling to its `exclude` list.

**Preview locally:** serve the repo root over HTTP (e.g. `python3 -m http.server 8080`); `.vscode/launch.json` points Chrome at `http://localhost:8080`. `404.html` uses root-absolute paths (`/js/...`), so it only works when served from the root.

## Rules

- Do all work on a new branch and open a pull request. Never push to `main` and never merge pull requests: Phillip merges.
- Always edit files locally in this repo and commit with git. Never use the GitHub plugin to write, push, or delete files. Use it only to open pull requests and check deploys.
- Keep the 911/988 crisis note (`<p class="footer-crisis">` in the footer) on every page, including any new page.
- Ask before adding tracking or analytics scripts, contact forms, or anything else that collects visitor information.
- Keep the site static HTML/CSS/vanilla JS with no framework. The video tooling in `video/src/` is the only exception.
- Changes to the site's wording need Celeste's approval. Propose the copy and flag it in the PR; don't treat it as final.

## Site structure: things duplicated across pages

Each top-level `*.html` page is standalone, and several pieces are copy-pasted into every page. A change to any of these must be applied to all pages (`index`, `bio`, `services`, `collaborative-divorce`, `office`, `fees`, `404`):

- `<header>` with the nav, including the Services dropdown (`.nav-group` / `.nav-sub`) and the `aria-current="page"` marker on the current page's link
- `<footer>`, including `&copy; <span data-year>…</span>` (`header-scroll.js` fills in the current year; the number in the HTML is the no-JS fallback)
- The skip link (`<a class="skip-link" href="#main">`) as the first thing in `<body>`, and `<main id="main">` as its target
- `<head>` block: Google Fonts (Cormorant Garamond + Nunito Sans), the favicon, and the SEO meta: `<title>`, description, canonical, Open Graph/Twitter tags pointing to `images/og-card.jpg`
- `<script src="js/header-scroll.js" defer>` (header darkening on scroll + mobile menu toggle)

SEO and discovery:
- Several pages carry JSON-LD (`application/ld+json`) in `<head>`. `index.html` defines the practice (`#practice`, with phone, email, price range, and service offers); `bio.html` defines the person (`bio.html#celeste-inman`); the services and collaborative-divorce pages contain `VideoObject` entries. Keep facts (fees, phone, credentials, service URLs/anchors) consistent between the JSON-LD, the visible copy, and `fees.html`.
- When you add or rename a page, update `sitemap.xml` (and its `lastmod` dates) and the nav on every page.

`office.html` is the only page with extra JS (`js/office.js`: reveal-on-scroll, hero parallax, pinned room zoom/pan driven by CSS vars `--scroll`, `--p`, `--pan`). It adds a `js` class to `<html>` inline so its CSS can fall back cleanly without JS. Its motion respects `prefers-reduced-motion`.

## Explainer videos (`video/`)

The `.mp4` files in `video/` (each with a `-poster.jpg`) are rendered from HTML animation sources in `video/src/`. The site currently embeds the **v3** videos (`services.html` → `what-is-play-therapy-v3`, `collaborative-divorce.html` → `collaborative-divorce-v3`); v2 is kept as the earlier version.

- `characters.js`: shared palette `P`, characters, and the playroom. `storybook.js`: motion/easing helpers, scenery, overlays, and the in-browser preview player. `puppet.js` (v3 only): posable articulated characters. Load order in the source pages is `characters.js` → `storybook.js` → `puppet.js`.
- Each source page defines `const DURATION` and a `renderAt(seconds)` function that draws a deterministic frame at time t on a fixed 1920×1080 `#stage`. Open the page in a browser to preview (space pauses, drag the bar to scrub). `?render` hides the UI.
- Render with `video/src/render.mjs` (Node 22+, drives headless Google Chrome from its macOS app path via DevTools, pipes frames to ffmpeg at 30fps):
  ```
  node video/src/render.mjs play-therapy-v3.html stills /tmp/out 5 12 20          # PNG stills at those seconds
  node video/src/render.mjs play-therapy-v3.html video video/what-is-play-therapy-v3.mp4 /path/to/ffmpeg
  ```
  The page argument is resolved relative to `video/src/`.
- If a video's narration or text changes, also update the "Read the video text" `<details>` transcript beside the `<video>` and the `VideoObject` JSON-LD on the page that embeds it.
