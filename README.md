# Flare FlareDrops — page clone

A static, self-contained recreation of the [flare.network/flaredrops](https://flare.network/flaredrops)
guide page, built for practice/learning with plain HTML, CSS, and vanilla JS.

## Structure

```
index.html        # markup
styles.css        # Flare dark theme, responsive layout
script.js         # year-tab filtering, mobile nav, high-contrast toggle, scroll-spy
assets/
  fonts/          # self-hosted Flare brand fonts (Satoshi, IBM Plex Mono, Manuka, pixel)
  img/            # logo, parachute, donut, awards, news dot-cloud graphics
```

## Run locally

Any static server works, e.g. with Node:

```bash
npx serve .
# or
node -e "require('http').createServer((q,s)=>require('fs').createReadStream('.'+(q.url==='/'?'/index.html':q.url)).pipe(s)).listen(8080)"
```

Then open http://localhost:8080.

## Features

- Sticky header with mega-menu navigation + mobile menu
- Hero with the real Flaredrop parachute art and "On this page" TOC
- "FlareDrops have ended" status alert (matches the live page's current state)
- FlareDrops stats, the real Community Rewards donut, and a year-filterable drop list (2023–2026)
- Criteria, How-it-works, prev/next guide nav, Related News tiles, full footer
- Working year tabs, high-contrast toggle, and anchor scroll-spy

## Notes

This is an unofficial clone for educational purposes and is **not** affiliated with Flare.
Satoshi and Manuka are commercial typefaces licensed by Flare; a separate license is
required to use them in a published project. Do not deploy this under Flare's name or
branding as if it were the genuine site.
