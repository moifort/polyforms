# Polyforms

The home page of Polyforms: the published apps, the open projects and how to get in touch.

The page is static, in `site/`, with no build step. French is the source language, in
`site/index.html`; the English text is in `site/i18n.js`.

## Preview

1. `python3 -m http.server 4321 -d site`
2. Open http://localhost:4321

## Publish

A push to `main` that touches `site/` publishes the page to GitHub Pages.
