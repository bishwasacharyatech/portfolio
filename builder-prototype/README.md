# Visual Builder Prototype

This is an isolated, disposable GrapesJS proof-of-concept. It is not connected to the live website, GitHub publishing, authentication, or any production content.

## Run

1. Open `index.html` in a modern desktop browser with internet access.
2. GrapesJS is loaded from a pinned CDN version.
3. Add blocks from the left panel, select elements on the canvas, and edit their styles in the right panel.
4. Use Desktop / Tablet / Mobile to switch canvas widths.
5. Save draft stores the GrapesJS project JSON in this browser's localStorage.
6. Export HTML downloads the current rendered HTML and CSS.

## Prototype limitations

- Browser-local save only; it does not sync to another browser or GitHub.
- CDN dependency; no offline support yet.
- The exported HTML is a test artifact, not the final Astro renderer format.
- No authentication, media upload service, collaborative editing, or production publishing.
- GrapesJS is only a candidate. The project must pass the rendering, serialization, responsive-style and accessibility tests before adoption.

## Acceptance checks

- Add, select, move, nest, duplicate and delete components.
- Change text and common layout/typography styles.
- Switch responsive canvas widths and inspect the result.
- Save, refresh, and load the saved project in the same browser.
- Export HTML and CSS and open the exported file independently.
